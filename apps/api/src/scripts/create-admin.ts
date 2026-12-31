/** ADMIN_PASSWORD=... node dist/scripts/create-admin.js admin@example.com "Full Name" */
import { emailSchema, passwordSchema } from '@ezitutor/contracts';
import { hash } from '@node-rs/argon2';
import { PrismaService } from '../common/prisma.service.js';

const [, , emailArg, name = 'Admin'] = process.argv;
const email = emailSchema.parse(emailArg);
// Taken from the environment so it does not stay in the shell history as an argument.
const password = passwordSchema.min(12).parse(process.env.ADMIN_PASSWORD);

const prisma = new PrismaService();
await prisma.user.create({
  data: {
    role: 'ADMIN',
    name,
    email,
    emailVerifiedAt: new Date(),
    passwordHash: await hash(password),
  },
});
await prisma.$disconnect();
console.log(`Admin ${email} created.`);
