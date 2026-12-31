import request from 'supertest';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { startApp, type TestApp } from './helpers.js';

let t: TestApp;
let admin: string;
beforeAll(async () => {
  t = await startApp();
  admin = await t.admin();
});
afterAll(() => t.app.close());

async function upload(token: string, purpose: string, mime: string, data: Buffer) {
  const { body } = await t
    .call('post', '/files/upload-url', token, { purpose, mime, size: data.length })
    .expect(201);
  const url = new URL(body.uploadUrl);
  await request(t.app.getHttpServer())
    .put(url.pathname + url.search)
    .set(body.headers)
    .send(data)
    .expect(200);
  const done = await t.call('post', `/files/${body.fileId}/complete`, token);
  return { fileId: body.fileId as string, status: done.status, body: done.body };
}
const image = () =>
  sharp({ create: { width: 900, height: 700, channels: 3, background: '#0f5c4a' } })
    .withExif({ IFD0: { Copyright: 'secret-location' } })
    .jpeg()
    .toBuffer();

async function addDocument(token: string, type: string) {
  const { fileId } = await upload(token, 'TUTOR_DOCUMENT', 'image/jpeg', await image());
  const res = await t.call('post', '/tutor/documents', token, { type, fileId }).expect(201);
  return res.body[0].id as string;
}

describe('profile approval', () => {
  it('needs a complete profile, then an admin, before it is public', async () => {
    const tutor = await t.user('TUTOR');
    const early = await t.call('post', '/tutor/profile/submit', tutor.token);
    expect(early.body.code).toBe('PROFILE_INCOMPLETE');

    await t.fillProfile(tutor.token);
    const { body: sent } = await t.call('post', '/tutor/profile/submit', tutor.token).expect(200);
    expect(sent.status).toBe('PENDING');
    await t.call('get', `/tutors/${sent.slug}`).expect(404);

    expect((await t.approve(admin, sent.id)).status).toBe(200);
    await t.call('get', `/tutors/${sent.slug}`).expect(200);
  });

  it('refuses approval when the tutor changed the profile after the admin opened it', async () => {
    const tutor = await t.user('TUTOR');
    await t.fillProfile(tutor.token);
    const { body } = await t.call('post', '/tutor/profile/submit', tutor.token);
    const seen = await t.call('get', `/admin/tutors/${body.id}`, admin);
    await t.call('patch', '/tutor/profile', tutor.token, { experienceYears: 40 }).expect(200);
    const res = await t.call('post', `/admin/tutors/${body.id}/approve`, admin, {
      revision: seen.body.revision,
    });
    expect(res.body.code).toBe('PROFILE_CHANGED');
  });

  it('holds text changes on a live profile until an admin approves them', async () => {
    const tutor = await t.liveTutor(admin);
    const intro = 'A brand new introduction that an admin has not looked at yet.';
    await t.call('patch', '/tutor/profile', tutor.token, { intro, feeMin: 11000, feeMax: 16000 });
    const before = (await t.call('get', `/tutors/${tutor.slug}`)).body;
    expect(before.intro).not.toBe(intro);
    expect(before.feeMin).toBe(11000);
    expect((await t.approve(admin, tutor.tutorId)).status).toBe(200);
    expect((await t.call('get', `/tutors/${tutor.slug}`)).body.intro).toBe(intro);
  });

  it('keeps a live profile when only its changes are rejected', async () => {
    const tutor = await t.liveTutor(admin);
    await t.call('patch', '/tutor/profile', tutor.token, { name: 'Bad Name' }).expect(200);
    await t
      .call('post', `/admin/tutors/${tutor.tutorId}/reject`, admin, {
        reason: 'Use your real name',
      })
      .expect(200);
    expect((await t.call('get', `/tutors/${tutor.slug}`)).body.name).toBe('Ayesha Khan');
    const own = (await t.call('get', '/tutor/profile', tutor.token)).body;
    expect(own).toMatchObject({ pendingChanges: null, rejectionReason: 'Use your real name' });
  });

  it('refuses contact details in public text', async () => {
    const tutor = await t.user('TUTOR');
    const res = await t.call('patch', '/tutor/profile', tutor.token, {
      intro: 'Please call me on 0300 1234567 for the best maths lessons.',
    });
    expect(res.body.fields).toEqual({ intro: 'noContactInfo' });
  });

  it('hides suspended profiles and accounts', async () => {
    const a = await t.liveTutor(admin);
    await t
      .call('post', `/admin/tutors/${a.tutorId}/suspend`, admin, { reason: 'Reported' })
      .expect(200);
    await t.call('get', `/tutors/${a.slug}`).expect(404);
    const b = await t.liveTutor(admin);
    await t
      .call('patch', `/admin/users/${b.id}/status`, admin, { status: 'SUSPENDED' })
      .expect(200);
    await t.call('get', `/tutors/${b.slug}`).expect(404);
    await t.call('get', '/me', b.token).expect(401);
  });
});

describe('files and verification', () => {
  it('cleans photos and keeps documents private', async () => {
    const tutor = await t.liveTutor(admin);
    const photo = await upload(tutor.token, 'PROFILE_PHOTO', 'image/jpeg', await image());
    expect(photo.status).toBe(200);
    const own = await t.call('patch', '/tutor/profile', tutor.token, { photoFileId: photo.fileId });
    const { pathname } = new URL(own.body.pendingChanges.photoUrl);
    const served = await request(t.app.getHttpServer()).get(pathname).expect(200);
    expect(served.headers['content-type']).toBe('image/webp');
    expect((await sharp(served.body).metadata()).exif).toBeUndefined();

    const docId = await addDocument(tutor.token, 'ID_FRONT');
    await t.call('get', `/admin/documents/${docId}/url`, tutor.token).expect(403);
    const { body } = await t.call('get', `/admin/documents/${docId}/url`, admin).expect(200);
    const url = new URL(body.url);
    await request(t.app.getHttpServer())
      .get(url.pathname + url.search)
      .expect(200);
    url.searchParams.set('key', 'documents/other');
    await request(t.app.getHttpServer())
      .get(url.pathname + url.search)
      .expect(403);
    expect(await t.prisma.auditLog.count({ where: { action: 'document.view' } })).toBe(1);
  });

  it('refuses a file that is not what it says, or that belongs to someone else', async () => {
    const tutor = await t.user('TUTOR');
    const fake = await upload(
      tutor.token,
      'TUTOR_DOCUMENT',
      'application/pdf',
      Buffer.from('<html>'),
    );
    expect(fake.body.code).toBe('FILE_INVALID');
    const other = await t.user('TUTOR');
    const mine = await upload(other.token, 'PROFILE_PHOTO', 'image/jpeg', await image());
    const res = await t.call('patch', '/tutor/profile', tutor.token, { photoFileId: mine.fileId });
    expect(res.body.code).toBe('FILE_INVALID');
  });

  it('gives the badge only after documents are checked, and removes it when education changes', async () => {
    const tutor = await t.liveTutor(admin);
    const verify = () => t.call('post', `/admin/tutors/${tutor.tutorId}/verify`, admin);
    expect((await verify()).body.code).toBe('DOCUMENTS_NOT_CHECKED');
    for (const type of ['ID_FRONT', 'DEGREE']) {
      const id = await addDocument(tutor.token, type);
      expect((await verify()).body.code).toBe('DOCUMENTS_NOT_CHECKED');
      await t.call('post', `/admin/documents/${id}/approve`, admin).expect(200);
    }
    await verify().expect(200);
    const verified = async () => (await t.call('get', `/tutors/${tutor.slug}`)).body.verified;
    expect(await verified()).toBe(true);

    await t.call('patch', '/tutor/profile', tutor.token, { qualification: 'PHD' }).expect(200);
    expect(await verified()).toBe(true);
    await t.approve(admin, tutor.tutorId);
    expect(await verified()).toBe(false);
  });
});

describe('privacy', () => {
  it('never shows private data in public answers', async () => {
    const tutor = await t.liveTutor(admin, {}, 'private.tutor@example.com');
    await t
      .call('patch', '/tutor/private', tutor.token, {
        fullAddress: 'House 77 Secret Street',
        cnic: '35202-1234567-1',
      })
      .expect(200);
    const row = await t.prisma.tutorPrivate.findUniqueOrThrow({
      where: { tutorId: tutor.tutorId },
    });
    expect(row.cnicEncrypted).not.toContain('1234567');

    const profile = await t.call('get', `/tutors/${tutor.slug}`).expect(200);
    const search = await t.call('get', '/tutors?pageSize=50').expect(200);
    for (const text of [profile.text, search.text]) {
      for (const secret of [
        tutor.phone,
        tutor.phone.slice(3),
        'private.tutor',
        'Secret',
        '1234567',
      ])
        expect(text).not.toContain(secret);
      for (const key of ['userId', 'phone', 'email', 'cnic', 'fullAddress', 'documents', 'status'])
        expect(text).not.toContain(`"${key}"`);
    }
    const own = await t.call('get', '/tutor/private', tutor.token);
    expect(own.body.cnicMasked).toBe('*********5671');
  });

  it('enforces roles on every area', async () => {
    const parent = await t.user('PARENT');
    const tutor = await t.user('TUTOR');
    await t.call('get', '/admin/stats').expect(401);
    for (const token of [parent.token, tutor.token])
      for (const path of ['/admin/stats', '/admin/users', '/admin/tutors', '/admin/audit-logs'])
        await t.call('get', path, token).expect(403);
    await t.call('get', '/tutor/profile', parent.token).expect(403);
    await t.call('get', '/tutor/requests', parent.token).expect(403);
    await t.call('get', '/parent/requests', tutor.token).expect(403);
    await t.call('get', '/admin/stats', admin).expect(200);
  });
});

describe('search', () => {
  it('combines filters, and matches subject and class on the same offering', async () => {
    const tutor = await t.liveTutor(admin, {
      gender: 'MALE',
      experienceYears: 33,
      feeMin: 90000,
      feeMax: 95000,
    });
    await t.call('put', '/tutor/profile/offerings', tutor.token, {
      offerings: [
        { subjectId: t.lists.physics.id, classLevelIds: [t.lists.olevel.id] },
        { subjectId: t.lists.maths.id, classLevelIds: [t.lists.primary.id] },
      ],
    });
    const found = async (q: string) =>
      (await t.call('get', `/tutors?pageSize=50&${q}`).expect(200)).body.items.some(
        (i: { id: string }) => i.id === tutor.tutorId,
      );
    expect(await found('subject=physics&classLevel=o-level')).toBe(true);
    expect(await found('subject=physics&classLevel=primary')).toBe(false);
    expect(await found('city=lahore&area=dha&mode=ONLINE&gender=MALE&minExperience=30')).toBe(true);
    expect(await found('gender=FEMALE')).toBe(false);
    expect(await found('mode=TUTOR_HOME')).toBe(false);
    expect(await found('feeMax=80000')).toBe(false);
    expect(await found('feeMin=92000&feeMax=93000')).toBe(true);
    await t.call('get', '/tutors?mode=NOPE').expect(400);
  });
});

describe('reports and lists', () => {
  it('needs a login and allows one open report', async () => {
    const tutor = await t.liveTutor(admin);
    const path = `/tutors/${tutor.tutorId}/reports`;
    await t.call('post', path, null, { reason: 'FAKE_PROFILE' }).expect(401);
    const parent = await t.user('PARENT');
    await t.call('post', path, parent.token, { reason: 'FAKE_PROFILE' }).expect(201);
    const again = await t.call('post', path, parent.token, { reason: 'OTHER' });
    expect(again.body.code).toBe('ALREADY_REPORTED');
    const list = await t.call('get', '/admin/reports?status=OPEN', admin).expect(200);
    expect(list.body.total).toBe(1);
  });

  it('lets an admin manage lists but not delete items in use', async () => {
    const created = await t
      .call('post', '/admin/catalog/subjects', admin, { nameEn: 'Art & Design' })
      .expect(201);
    expect(created.body.slug).toBe('art-design');
    await t.call('delete', `/admin/catalog/subjects/${created.body.id}`, admin).expect(200);
    const used = await t.call('delete', `/admin/catalog/subjects/${t.lists.maths.id}`, admin);
    expect(used.body.code).toBe('IN_USE');
    const orphan = await t.call('post', '/admin/catalog/areas', admin, { nameEn: 'Nowhere' });
    expect(orphan.body.fields).toEqual({ cityId: 'required' });
    await t.call('get', '/admin/catalog/nope', admin).expect(404);
  });
});
