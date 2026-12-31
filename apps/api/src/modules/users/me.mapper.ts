import type { Locale, Me } from '@ezitutor/contracts';
import type { User } from '../../generated/prisma/client.js';

export const toMe = (u: User): Me => ({
  id: u.id,
  role: u.role,
  name: u.name,
  phone: u.phone,
  email: u.email,
  phoneVerified: !!u.phoneVerifiedAt,
  emailVerified: !!u.emailVerifiedAt,
  locale: u.locale as Locale,
});
