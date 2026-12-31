import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { hash } from '@node-rs/argon2';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/common/prisma.service.js';
import { EmailProvider, SmsProvider } from '../src/providers/messaging.js';
import { setupApp } from '../src/setup.js';

export const messages: { to: string; text: string }[] = [];
export const lastCode = (to: string) =>
  /\d{6}/.exec(messages.filter((m) => m.to === to).at(-1)?.text ?? '')?.[0] ?? 'none';

export const PASSWORD = 'correct horse';

export async function startApp() {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(SmsProvider)
    .useValue({ send: async (to: string, text: string) => void messages.push({ to, text }) })
    .overrideProvider(EmailProvider)
    .useValue({
      send: async (to: string, _s: string, text: string) => void messages.push({ to, text }),
    })
    .compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>({ logger: ['error'] });
  setupApp(app);
  await app.init();
  const prisma = app.get(PrismaService);
  await prisma.$executeRawUnsafe(
    `TRUNCATE users, cities, subjects, class_levels, languages, verification_codes, contact_messages, audit_logs CASCADE`,
  );

  type Method = 'get' | 'post' | 'put' | 'patch' | 'delete';
  /** Calls the API as a user (token) or a visitor (null). */
  const call = (method: Method, path: string, token: string | null = null, body?: object) => {
    const req = request(app.getHttpServer())[method](`/api/v1${path}`);
    if (token) void req.set('Authorization', `Bearer ${token}`);
    return body ? req.send(body) : req;
  };

  const city = await prisma.city.create({ data: { slug: 'lahore', nameEn: 'Lahore' } });
  const area = await prisma.area.create({
    data: { slug: 'dha', nameEn: 'DHA', cityId: city.id },
  });
  const [maths, physics] = await Promise.all(
    ['Maths', 'Physics'].map((nameEn) =>
      prisma.subject.create({ data: { nameEn, slug: nameEn.toLowerCase() } }),
    ),
  );
  const [olevel, primary] = await Promise.all(
    ['O Level', 'Primary'].map((nameEn) =>
      prisma.classLevel.create({
        data: { nameEn, slug: nameEn.toLowerCase().replace(' ', '-') },
      }),
    ),
  );
  const urdu = await prisma.language.create({ data: { slug: 'urdu', nameEn: 'Urdu' } });
  const lists = {
    city,
    area,
    maths: maths!,
    physics: physics!,
    olevel: olevel!,
    primary: primary!,
    urdu,
  };

  let n = 0;
  const phone = () => `+92311${String(++n).padStart(7, '0')}`;

  async function user(role: 'PARENT' | 'TUTOR', opts: { email?: string; verify?: boolean } = {}) {
    const number = phone();
    const res = await call('post', '/auth/register', null, {
      role,
      name: `${role} ${n}`,
      phone: number,
      email: opts.email,
      password: PASSWORD,
    }).expect(201);
    const token = res.body.accessToken as string;
    if (opts.verify !== false)
      await call('post', '/auth/phone/verify', token, { code: lastCode(number) }).expect(200);
    return { token, phone: number, id: res.body.user.id as string };
  }

  async function admin() {
    const email = `admin${++n}@example.com`;
    await prisma.user.create({
      data: { role: 'ADMIN', name: 'Admin', email, passwordHash: await hash(PASSWORD) },
    });
    const res = await call('post', '/auth/login', null, { identifier: email, password: PASSWORD });
    return res.body.accessToken as string;
  }

  /** Fills every required part of a tutor's profile. */
  async function fillProfile(token: string, extra: object = {}) {
    await call('patch', '/tutor/profile', token, {
      name: 'Ayesha Khan',
      gender: 'FEMALE',
      cityId: city.id,
      areaId: area.id,
      qualification: 'MASTERS',
      institution: 'Punjab University',
      experienceYears: 5,
      modes: ['ONLINE', 'PARENT_HOME'],
      feeMin: 10000,
      feeMax: 15000,
      intro: 'I teach maths to school students and make hard ideas simple.',
      ...extra,
    }).expect(200);
    await call('put', '/tutor/profile/offerings', token, {
      offerings: [{ subjectId: lists.maths.id, classLevelIds: [lists.olevel.id] }],
    }).expect(200);
    await call('put', '/tutor/profile/availability', token, {
      slots: [{ weekday: 0, startMinute: 960, endMinute: 1080 }],
    }).expect(200);
    await call('put', '/tutor/profile/languages', token, { languageIds: [urdu.id] }).expect(200);
  }

  async function approve(adminToken: string, tutorId: string) {
    const { body } = await call('get', `/admin/tutors/${tutorId}`, adminToken).expect(200);
    return call('post', `/admin/tutors/${tutorId}/approve`, adminToken, {
      revision: body.revision,
    });
  }

  async function liveTutor(adminToken: string, extra: object = {}, email?: string) {
    const tutor = await user('TUTOR', { email });
    await fillProfile(tutor.token, extra);
    const { body } = await call('post', '/tutor/profile/submit', tutor.token).expect(200);
    await approve(adminToken, body.id as string).then((r) => {
      if (r.status !== 200) throw new Error(JSON.stringify(r.body));
    });
    return { ...tutor, tutorId: body.id as string, slug: body.slug as string };
  }

  return { app, prisma, call, lists, user, admin, fillProfile, approve, liveTutor, phone };
}
export type TestApp = Awaited<ReturnType<typeof startApp>>;
