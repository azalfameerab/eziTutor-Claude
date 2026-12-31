/**
 * pnpm db:seed                 lists + sample people (development only)
 * node dist/scripts/seed.js --lists-only   lists only, safe for production and to run again
 */
import { slugify } from '@ezitutor/core';
import { hash } from '@node-rs/argon2';
import { PrismaService } from '../common/prisma.service.js';
import { isProduction } from '../config.js';
import { cities, classLevels, languages, sampleTutors, subjects } from './seed-data.js';

const listsOnly = process.argv.includes('--lists-only');
if (isProduction && !listsOnly)
  throw new Error('Sample people must not go into production. Use --lists-only.');

const prisma = new PrismaService();
const item = ([nameEn, nameUr]: [string, string | null], sortOrder: number) => ({
  slug: slugify(nameEn),
  nameEn,
  nameUr,
  sortOrder,
});

async function seedLists() {
  await prisma.subject.createMany({ data: subjects.map(item), skipDuplicates: true });
  await prisma.classLevel.createMany({ data: classLevels.map(item), skipDuplicates: true });
  await prisma.language.createMany({ data: languages.map(item), skipDuplicates: true });
  for (const [i, city] of cities.entries()) {
    const data = item(city.name, i);
    const { id } = await prisma.city.upsert({
      where: { slug: data.slug },
      create: data,
      update: {},
    });
    await prisma.area.createMany({
      data: city.areas.map((a, n) => ({ ...item(a, n), cityId: id })),
      skipDuplicates: true,
    });
  }
}

async function seedPeople() {
  const passwordHash = await hash('password123');
  const now = new Date();
  const verified = { phoneVerifiedAt: now, emailVerifiedAt: now, passwordHash };
  const person = (name: string, email: string, n: number) => ({
    name,
    email,
    phone: `+9230000000${String(n).padStart(2, '0')}`,
    ...verified,
  });

  await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    create: { ...person('Admin', 'admin@example.com', 0), role: 'ADMIN' },
    update: {},
  });
  for (const [i, share] of [false, true].entries()) {
    const email = `parent${i + 1}@example.com`;
    await prisma.user.upsert({
      where: { email },
      create: {
        ...person(i ? 'Imran Malik' : 'Saima Raza', email, i + 1),
        role: 'PARENT',
        parent: { create: { shareContactInfo: share } },
      },
      update: {},
    });
  }

  const subjectIds = new Map((await prisma.subject.findMany()).map((s) => [s.nameEn, s.id]));
  const levelIds = new Map((await prisma.classLevel.findMany()).map((s) => [s.nameEn, s.id]));
  const languageIds = new Map((await prisma.language.findMany()).map((s) => [s.nameEn, s.id]));
  const must = (map: Map<string, string>, key: string) => {
    const id = map.get(key);
    if (!id) throw new Error(`Seed data uses an unknown name: ${key}`);
    return id;
  };

  for (const [i, t] of sampleTutors.entries()) {
    const email = `tutor${i + 1}@example.com`;
    if (await prisma.user.findUnique({ where: { email } })) continue;
    const area = await prisma.area.findFirstOrThrow({
      where: { slug: t.area, city: { slug: t.city } },
    });
    const status = t.status ?? 'APPROVED';
    await prisma.user.create({
      data: {
        ...person(t.name, email, 10 + i),
        role: 'TUTOR',
        tutor: {
          create: {
            slug: slugify(t.name),
            name: t.name,
            status,
            gender: t.gender,
            cityId: area.cityId,
            areaId: area.id,
            qualification: t.qualification,
            institution: t.institution,
            experienceYears: t.years,
            modes: t.modes,
            feeMin: t.fee[0],
            feeMax: t.fee[1],
            intro: t.intro,
            submittedAt: status === 'PENDING' ? now : null,
            approvedAt: status === 'APPROVED' ? new Date(now.getTime() - i * 86_400_000) : null,
            verifiedAt: t.verified ? now : null,
            private: { create: { fullAddress: 'Sample address, not real' } },
            offerings: {
              create: Object.entries(t.offerings).flatMap(([subject, levels]) =>
                levels.map((level) => ({
                  subjectId: must(subjectIds, subject),
                  classLevelId: must(levelIds, level),
                })),
              ),
            },
            languages: { create: t.languages.map((l) => ({ languageId: must(languageIds, l) })) },
            availability: {
              create: t.days.map((weekday) => ({
                weekday,
                startMinute: t.hours[0] * 60,
                endMinute: t.hours[1] * 60,
              })),
            },
          },
        },
      },
    });
  }
}

await seedLists();
if (!listsOnly) await seedPeople();
await prisma.$disconnect();
console.log(listsOnly ? 'Lists added.' : 'Lists and sample people added. Password: password123');
