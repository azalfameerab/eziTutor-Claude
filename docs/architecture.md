# How it works

## Who can see what

| Detail                                  | Who sees it                                              |
| --------------------------------------- | -------------------------------------------------------- |
| Public tutor profile                    | Everyone, after an admin approves it                     |
| Tutor's phone                           | A parent whose request the tutor accepted, and admins    |
| Tutor's email, address, CNIC, documents | The tutor and admins                                     |
| Parent's phone and email                | Tutors who got a request while sharing is on, and admins |

- The sharing rules are in `packages/core/src/contact-policy.ts` and the API applies them on each read. Turning sharing off hides details at once.
- A choice on one request wins over the parent's general setting.
- Public data is built field by field from a fixed list. New private columns cannot leak by accident.
- **Requirement posts later:** use the same `contact-policy` functions when you build the response for a tutor.

## Security

- Passwords use Argon2id. CNIC numbers are encrypted.
- Access tokens last 15 minutes. Refresh tokens last 30 days, change on each use, and only their hashes are stored. Reusing an old one logs out that session.
- Every API route needs a login unless it is marked `@Public()`. `@Roles()` limits it further.
- Documents are in a private bucket. Admins open them with links that last 2 minutes, and each opening is logged.
- Limits: 300 requests a minute per address, fewer for login and codes, and 10 tries per account in 15 minutes.

## Rules worth knowing

- One role per account.
- Changes to name, photo, introduction, qualification or institution on a live profile wait for an admin. A changed education removes the Verified badge when it is approved.
- One waiting request per parent and tutor. It expires after 14 days.
- Fees are in rupees per month.

## Add Urdu

1. Copy `packages/i18n/src/messages/en.json` to `ur.json` and translate the values.
2. Import it and add `'ur'` to `locales` in `packages/i18n/src/index.ts`.
3. Fill in the Urdu names of subjects, classes and cities in **Admin, Lists**.

Pages appear at `/ur` and turn right-to-left. You still need to add an Urdu font in `apps/web/src/app/[locale]/layout.tsx` and a language switch in the header.

## Mobile app (Expo)

Add it as `apps/mobile` and use `contracts`, `core`, `api-client`, `hooks`, `i18n` and `design-tokens`. Create the client with `platform: 'mobile'` and a `store` that keeps the refresh token in `expo-secure-store`. Then wrap the app in `SessionProvider`. Only screens need to be written.

## Later features

Requirement posts, reviews, chat, notifications, featured profiles and payments can be added as new tables that point to the existing user, tutor and request tables. Profiles already have rating fields, shown as "No reviews yet".
