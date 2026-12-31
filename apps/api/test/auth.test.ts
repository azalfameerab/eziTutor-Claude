import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { lastCode, messages, PASSWORD, startApp, type TestApp } from './helpers.js';

let t: TestApp;
beforeAll(async () => void (t = await startApp()));
afterAll(() => t.app.close());

const clearCodes = () => t.prisma.verificationCode.deleteMany();

describe('register and login', () => {
  it('registers, normalises the phone and never returns the password', async () => {
    const res = await t
      .call('post', '/auth/register', null, {
        role: 'PARENT',
        name: 'Sara',
        phone: '0300 1112223',
        email: 'Sara@Example.com',
        password: PASSWORD,
      })
      .expect(201);
    expect(res.body.user).toMatchObject({
      phone: '+923001112223',
      email: 'sara@example.com',
      phoneVerified: false,
    });
    expect(res.body.refreshToken).toBeTruthy();
    expect(JSON.stringify(res.body)).not.toContain('assword');
  });

  it('logs in with phone or email and rejects a wrong password', async () => {
    for (const identifier of ['03001112223', 'sara@example.com'])
      await t.call('post', '/auth/login', null, { identifier, password: PASSWORD }).expect(200);
    const bad = await t.call('post', '/auth/login', null, {
      identifier: '03001112223',
      password: 'nope-nope',
    });
    const missing = await t.call('post', '/auth/login', null, {
      identifier: '03009999999',
      password: 'nope-nope',
    });
    expect(bad.status).toBe(401);
    expect(missing.body).toEqual(bad.body);
  });

  it('cannot register an admin or a taken phone', async () => {
    const base = { name: 'Ali', phone: '03001112223', password: PASSWORD };
    const admin = await t.call('post', '/auth/register', null, { ...base, role: 'ADMIN' });
    expect(admin.body).toMatchObject({ code: 'VALIDATION_FAILED', fields: { role: 'invalid' } });
    const taken = await t.call('post', '/auth/register', null, { ...base, role: 'TUTOR' });
    expect(taken.body.code).toBe('PHONE_TAKEN');
  });
});

describe('codes', () => {
  it('logs in by OTP, works once, and drops a password set before ownership was proven', async () => {
    const user = await t.user('PARENT', { verify: false });
    await t.call('post', '/auth/otp/request', null, { phone: user.phone }).expect(200);
    const body = { phone: user.phone, code: lastCode(user.phone) };
    const res = await t.call('post', '/auth/otp/verify', null, body).expect(200);
    expect(res.body.user.phoneVerified).toBe(true);
    await t.call('post', '/auth/otp/verify', null, body).expect(400);
    await t.call('get', '/me', user.token).expect(401);
    await t
      .call('post', '/auth/login', null, { identifier: user.phone, password: PASSWORD })
      .expect(401);
  });

  it('answers the same for unknown numbers and sends nothing', async () => {
    const before = messages.length;
    await t
      .call('post', '/auth/otp/request', null, { phone: '03219999999' })
      .expect(200, { ok: true });
    expect(messages).toHaveLength(before);
  });

  it('stops after five wrong tries', async () => {
    const user = await t.user('PARENT');
    await t.call('post', '/auth/otp/request', null, { phone: user.phone }).expect(200);
    const code = lastCode(user.phone);
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 0; i < 5; i++)
      await t.call('post', '/auth/otp/verify', null, { phone: user.phone, code: wrong });
    await t.call('post', '/auth/otp/verify', null, { phone: user.phone, code }).expect(400);
  });

  it('limits how often a code is sent', async () => {
    const user = await t.user('PARENT', { verify: false });
    const res = await t.call('post', '/auth/phone/send-code', user.token);
    expect(res.body.code).toBe('CODE_COOLDOWN');
  });

  it('resets a password and ends old sessions', async () => {
    const user = await t.user('PARENT');
    await clearCodes();
    await t.call('post', '/auth/password/forgot', null, { identifier: user.phone }).expect(200);
    await t
      .call('post', '/auth/password/reset', null, {
        identifier: user.phone,
        code: lastCode(user.phone),
        password: 'a new password',
      })
      .expect(200);
    await t.call('get', '/me', user.token).expect(401);
    await t
      .call('post', '/auth/login', null, { identifier: user.phone, password: 'a new password' })
      .expect(200);
  });

  it('releases an email that was never confirmed', async () => {
    const first = await t.user('PARENT', { email: 'shared@example.com' });
    await t.user('PARENT', { email: 'shared@example.com' });
    expect((await t.call('get', '/me', first.token)).body.email).toBeNull();
  });
});

describe('sessions', () => {
  const login = async (phone: string) =>
    (await t.call('post', '/auth/login', null, { identifier: phone, password: PASSWORD })).body;

  it('rotates refresh tokens and ends the session when an old one is reused', async () => {
    const user = await t.user('PARENT');
    const first = await login(user.phone);
    const refresh = (refreshToken: string) =>
      t.call('post', '/auth/refresh', null, { refreshToken });
    const second = (await refresh(first.refreshToken).expect(200)).body;
    expect(second.refreshToken).not.toBe(first.refreshToken);
    // A phone that lost the answer can retry shortly after
    const third = (await refresh(first.refreshToken).expect(200)).body;
    await t.prisma.session.updateMany({ data: { rotatedAt: new Date(Date.now() - 60_000) } });
    await refresh(first.refreshToken).expect(401);
    await refresh(third.refreshToken).expect(401);
    await t.call('get', '/me', third.accessToken).expect(401);
  });

  it('keeps the web refresh token in an httpOnly cookie', async () => {
    const user = await t.user('PARENT');
    const agent = request.agent(t.app.getHttpServer());
    const res = await agent
      .post('/api/v1/auth/login')
      .set('X-Client', 'web')
      .send({ identifier: user.phone, password: PASSWORD });
    expect(res.body.refreshToken).toBeUndefined();
    expect(res.headers['set-cookie']![0]).toMatch(/HttpOnly.*SameSite=Lax/);
    // Without the header another site could not use the cookie
    await agent.post('/api/v1/auth/refresh').send({}).expect(401);
    await agent.post('/api/v1/auth/refresh').set('X-Client', 'web').send({}).expect(200);
  });

  it('logs out at once', async () => {
    const user = await t.user('PARENT');
    await t.call('post', '/auth/logout', user.token).expect(200);
    await t.call('get', '/me', user.token).expect(401);
  });

  it('deletes an account and its personal data', async () => {
    const user = await t.user('TUTOR');
    await t.call('delete', '/me', user.token).expect(200);
    const row = await t.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(row).toMatchObject({ status: 'DELETED', phone: null, passwordHash: null });
    await t.call('get', '/me', user.token).expect(401);
  });
});
