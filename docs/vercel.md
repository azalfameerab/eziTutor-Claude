# Deploy on Vercel

`vercel.json` puts the website and the API in one Vercel project, on one address. `/api/...` goes to the API and everything else to the website.

## Trial mode: see it live first

A test site needs only a PostgreSQL database. Add these for **Production** and deploy:

| Name                                                                             | Value                                                               |
| -------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `TRIAL_MODE`                                                                     | `true`                                                              |
| `DATABASE_URL`                                                                   | Database address                                                    |
| `JWT_SECRET`, `CODE_SECRET`, `ENCRYPTION_KEY`, `INTERNAL_API_KEY`, `CRON_SECRET` | A different random secret for each, made with the command in step 2 |

The quick way:

1. In the Vercel project, open **Storage**, create a Neon database and connect it to the project. This adds `DATABASE_URL`.
2. Run this command. Paste its 6 lines into the first **Key** box under **Settings, Environment Variables**, and tick **Production**.

   ```bash
   node -e "const r=()=>require('crypto').randomBytes(32).toString('hex');console.log(['TRIAL_MODE=true',...['JWT_SECRET','CODE_SECRET','ENCRYPTION_KEY','INTERNAL_API_KEY','CRON_SECRET'].map(k=>k+'='+r())].join('\n'))"
   ```

3. Open **Deployments** and redeploy the newest one. Do not import the repository again: that makes a new project without settings.

Then make the first admin (step 4).

- SMS codes and emails are written in Vercel's **Logs** and not sent. Search there for "is your eziTutor code".
- Photo and document uploads are off, so no tutor can get the Verified badge.
- Every page shows a notice, and search engines are asked to stay away.

**Do not invite real users in trial mode.** Anyone who can open your Vercel logs can read the login codes. Before launch, complete the steps below, delete `TRIAL_MODE`, use a new empty database and deploy again.

## 1. Get the outside services

| Need                                      | Examples                                                                                     |
| ----------------------------------------- | -------------------------------------------------------------------------------------------- |
| PostgreSQL                                | Neon, Supabase                                                                               |
| File storage (S3-compatible, two buckets) | Cloudflare R2, Supabase Storage, AWS S3                                                      |
| SMS                                       | Any provider that can be called by a webhook, see [deployment](deployment.md#3-api-settings) |
| Email (SMTP)                              | Resend, Brevo, your own mailbox                                                              |
| Redis (recommended)                       | Upstash. Without it, limits on repeated requests are weak on Vercel                          |

Bucket rules are in [deployment, step 2](deployment.md#2-storage).

## 2. Add the settings

In Vercel open **Settings, Environment Variables** and add these for **Production**:

| Name                                                                   | Value                                                                       |
| ---------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `DATABASE_URL`                                                         | Database address. Use the pooled one if there is one                        |
| `DATABASE_URL_UNPOOLED`                                                | Direct database address. Only if `DATABASE_URL` is pooled                   |
| `REDIS_URL`                                                            | Starts with `rediss://`                                                     |
| `JWT_SECRET`                                                           | Random secret 1                                                             |
| `CODE_SECRET`                                                          | Random secret 2                                                             |
| `ENCRYPTION_KEY`                                                       | Random secret 3. Keep a copy: without it, saved CNIC numbers cannot be read |
| `INTERNAL_API_KEY`                                                     | Random secret 4                                                             |
| `CRON_SECRET`                                                          | Random secret 5                                                             |
| `STORAGE_DRIVER`                                                       | `s3`                                                                        |
| `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | From your storage provider                                                  |
| `S3_PRIVATE_BUCKET`, `S3_PUBLIC_BUCKET`                                | Two different bucket names                                                  |
| `S3_PUBLIC_URL`                                                        | Public web address of the public bucket                                     |
| `SMS_DRIVER`                                                           | `webhook`                                                                   |
| `SMS_WEBHOOK_URL`, `SMS_WEBHOOK_TOKEN`                                 | From your SMS provider                                                      |
| `EMAIL_DRIVER`                                                         | `smtp`                                                                      |
| `SMTP_URL`                                                             | `smtps://user:password@host:465`                                            |
| `EMAIL_FROM`                                                           | `eziTutor <no-reply@your-domain>`                                           |

Make each random secret with this command. Run it once for each:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Do not add `API_URL`, `WEB_URL`, `NEXT_PUBLIC_API_URL` or `NEXT_PUBLIC_SITE_URL`. The project finds its own address.

## 3. Deploy

Each production build checks the settings, updates the database, and adds subjects, classes, cities and languages to an empty database. If something is wrong, the build stops. Search the build log for **EZITUTOR DEPLOY PROBLEM** to see why.

Preview builds do not change the database. Give previews their own database, never the production one.

## 4. Make the first admin

Run this on your computer in the project folder, after the [local setup](../README.md#start). Use the direct database address from Vercel's settings.

```bash
cd apps/api && DATABASE_URL='postgresql://...' ADMIN_PASSWORD='a long password' node dist/scripts/create-admin.js you@example.com "Your Name"
```

## Good to know

- Old requests are shown as expired on time. A daily job, called by Vercel Cron, cleans the database and unused files.
- After adding your own domain, deploy again so links use it.
