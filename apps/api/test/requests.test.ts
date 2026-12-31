import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { lastCode, startApp, type TestApp } from './helpers.js';

let t: TestApp;
let admin: string;
let tutor: Awaited<ReturnType<TestApp['liveTutor']>>;
let parent: Awaited<ReturnType<TestApp['user']>>;
let n = 0;

beforeAll(async () => {
  t = await startApp();
  admin = await t.admin();
});
afterAll(() => t.app.close());
beforeEach(async () => {
  tutor = await t.liveTutor(admin);
  const email = `parent${++n}@example.com`;
  parent = await t.user('PARENT', { email });
  await t.call('post', '/auth/email/send-code', parent.token).expect(200);
  await t.call('post', '/auth/email/verify', parent.token, { code: lastCode(email) }).expect(200);
});

const send = (extra: object = {}, token = parent.token) =>
  t.call('post', '/parent/requests', token, {
    tutorId: tutor.tutorId,
    subjectId: t.lists.maths.id,
    classLevelId: t.lists.olevel.id,
    mode: 'ONLINE',
    ...extra,
  });
const setting = (shareContactInfo: boolean) =>
  t.call('patch', '/parent/settings', parent.token, { shareContactInfo }).expect(200);
const override = (id: string, shareContact: boolean | null) =>
  t
    .call('patch', `/parent/requests/${id}/contact-sharing`, parent.token, { shareContact })
    .expect(200);
const seenByTutor = async () => {
  const res = await t.call('get', '/tutor/requests', tutor.token).expect(200);
  return { contact: res.body.items[0].parentContact, text: res.text };
};
const seenByParent = async (id: string) =>
  (await t.call('get', `/parent/requests/${id}`, parent.token).expect(200)).body.tutorPhone;
const answer = (id: string, action: 'accept' | 'decline', token = tutor.token) =>
  t.call('post', `/tutor/requests/${id}/${action}`, token);

describe('contact sharing', () => {
  it('is off by default: hidden before and after acceptance, and the parent gets the tutor phone', async () => {
    expect((await t.call('get', '/parent/settings', parent.token)).body.shareContactInfo).toBe(
      false,
    );
    const { body } = await send().expect(201);
    expect(body).toMatchObject({ tutorPhone: null, sharingNow: false });
    expect((await seenByTutor()).contact).toBeNull();
    expect((await seenByTutor()).text).not.toContain(parent.phone);

    const accepted = await answer(body.id, 'accept').expect(200);
    expect(accepted.text).not.toContain(parent.phone);
    expect((await seenByTutor()).contact).toBeNull();
    expect(await seenByParent(body.id)).toBe(tutor.phone);
  });

  it('shows phone and email as soon as the request arrives when the setting is on', async () => {
    await setting(true);
    const { body } = await send().expect(201);
    expect((await seenByTutor()).contact).toEqual({
      phone: parent.phone,
      email: `parent${n}@example.com`,
    });
    // The tutor's phone still waits for acceptance
    expect(await seenByParent(body.id)).toBeNull();
  });

  it('follows later changes to the setting, unless the request has its own choice', async () => {
    const { body } = await send().expect(201);
    await setting(true);
    expect((await seenByTutor()).contact).not.toBeNull();
    await override(body.id, false);
    expect((await seenByTutor()).contact).toBeNull();
    await override(body.id, null);
    expect((await seenByTutor()).contact).not.toBeNull();
    await setting(false);
    expect((await seenByTutor()).contact).toBeNull();
    await override(body.id, true);
    expect((await seenByTutor()).contact).not.toBeNull();
  });

  it.each(['decline', 'cancel', 'expire'])('shares nothing after %s', async (how) => {
    const { body } = await send({ shareContact: true }).expect(201);
    if (how === 'decline') await answer(body.id, 'decline').expect(200);
    if (how === 'cancel')
      await t.call('post', `/parent/requests/${body.id}/cancel`, parent.token).expect(200);
    if (how === 'expire')
      await t.prisma.contactRequest.update({
        where: { id: body.id },
        data: { expiresAt: new Date(0) },
      });
    expect((await seenByTutor()).contact).toBeNull();
    expect(await seenByParent(body.id)).toBeNull();
    expect((await answer(body.id, 'accept')).body.code).toBe('REQUEST_NOT_PENDING');
  });

  it('stops sharing when the tutor is suspended', async () => {
    const { body } = await send({ shareContact: true }).expect(201);
    await answer(body.id, 'accept').expect(200);
    await t.call('post', `/admin/tutors/${tutor.tutorId}/suspend`, admin, { reason: 'Reported' });
    expect((await seenByTutor()).contact).toBeNull();
    expect(await seenByParent(body.id)).toBeNull();
  });

  it('never shares an unconfirmed email', async () => {
    await t.call('patch', '/me', parent.token, { email: 'someone.else@example.com' }).expect(200);
    await send({ shareContact: true }).expect(201);
    expect((await seenByTutor()).contact).toEqual({ phone: parent.phone, email: null });
  });
});

describe('request rules', () => {
  it('belongs to its own parent and tutor only', async () => {
    const { body } = await send().expect(201);
    const otherParent = await t.user('PARENT');
    const otherTutor = await t.liveTutor(admin);
    await t.call('get', `/parent/requests/${body.id}`, otherParent.token).expect(404);
    await t
      .call('patch', `/parent/requests/${body.id}/contact-sharing`, otherParent.token, {
        shareContact: true,
      })
      .expect(404);
    await answer(body.id, 'accept', otherTutor.token).expect(404);
    await answer(body.id, 'accept', parent.token).expect(403);
  });

  it('allows one waiting request per tutor, even with parallel clicks', async () => {
    const results = await Promise.all([send(), send(), send()]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409]);
  });

  it('needs a confirmed phone and something the tutor offers', async () => {
    const fresh = await t.user('PARENT', { verify: false });
    expect((await send({}, fresh.token)).body.code).toBe('PHONE_NOT_VERIFIED');
    expect((await send({ subjectId: t.lists.physics.id })).body.code).toBe('SUBJECT_NOT_OFFERED');
    expect((await send({ mode: 'TUTOR_HOME' })).body.code).toBe('MODE_NOT_OFFERED');
  });

  it('accepts a demo class with a future time', async () => {
    const future = new Date(Date.now() + 86_400_000).toISOString();
    const past = new Date(Date.now() - 86_400_000).toISOString();
    expect((await send({ demoRequested: true, demoPreferredAt: past })).status).toBe(400);
    const ok = await send({ demoRequested: true, demoPreferredAt: future }).expect(201);
    expect(ok.body).toMatchObject({ demoRequested: true, demoPreferredAt: future });
  });
});

describe('saved tutors', () => {
  it('saves, lists and removes', async () => {
    const path = `/parent/saved-tutors/${tutor.tutorId}`;
    await t.call('put', path, parent.token).expect(200);
    await t.call('put', path, parent.token).expect(200);
    const list = await t.call('get', '/parent/saved-tutors', parent.token).expect(200);
    expect(list.body.items.map((i: { id: string }) => i.id)).toEqual([tutor.tutorId]);
    await t.call('delete', path, parent.token).expect(200);
    expect((await t.call('get', '/parent/saved-tutors', parent.token)).body.total).toBe(0);
  });
});
