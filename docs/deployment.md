# Deployment

You need: two containers (API and website), PostgreSQL 16+, an S3-compatible service, an SMS provider and an SMTP email service. Add Redis if you run more than one API container.

## 1. Domains

Put both on the same parent domain, for example `www.example.com` and `api.example.com`, with HTTPS. The login cookie does not work across different sites.

## 2. Storage

Make two buckets:

- **Private:** block all public access. It holds ID and degree documents, and new uploads.
- **Public:** allow public reading of files, but not listing. It holds profile photos.

On the private bucket, allow browser uploads (CORS) from the website address: method `PUT`, header `content-type`.

## 3. API settings

Start from `apps/api/.env.example`. The API refuses to start in production with example secrets, local storage or console SMS and email.

| Setting                                                           | Value                                                                                                                                           |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                                                        | `production`                                                                                                                                    |
| `API_URL`, `WEB_URL`, `CORS_ORIGINS`                              | Your HTTPS addresses                                                                                                                            |
| `TRUST_PROXY`                                                     | Number of proxies in front of the API, usually `1`. A wrong value breaks rate limits                                                            |
| `DATABASE_URL`, `REDIS_URL`                                       | Your services                                                                                                                                   |
| `JWT_SECRET`, `CODE_SECRET`, `INTERNAL_API_KEY`, `ENCRYPTION_KEY` | A different `openssl rand -hex 32` for each                                                                                                     |
| `STORAGE_DRIVER=s3`, `S3_*`                                       | Your buckets                                                                                                                                    |
| `SMS_DRIVER=webhook`, `SMS_WEBHOOK_URL`, `SMS_WEBHOOK_TOKEN`      | Gets `{"to","message"}` by POST with a Bearer token. Providers with another format need a small change in `apps/api/src/providers/messaging.ts` |
| `EMAIL_DRIVER=smtp`, `SMTP_URL`, `EMAIL_FROM`                     | Your email service                                                                                                                              |

**Back up `ENCRYPTION_KEY` in a safe place.** Without it, saved CNIC numbers cannot be read.

## 4. Build

```bash
docker build -f apps/api/Dockerfile -t ezitutor-api .
```

```bash
docker build -f apps/web/Dockerfile -t ezitutor-web --build-arg NEXT_PUBLIC_API_URL=https://api.example.com/api/v1 --build-arg NEXT_PUBLIC_SITE_URL=https://www.example.com .
```

The website container needs `INTERNAL_API_KEY` (same value as the API) when it runs. `API_INTERNAL_URL` is optional: a private address for the API, ending in `/api/v1`.

## 5. First start

Put the API settings in `api.env`, then update the database. Repeat this command before each new release:

```bash
docker run --rm --env-file api.env ezitutor-api npx prisma migrate deploy
```

Add subjects, classes, cities and languages, without sample people:

```bash
docker run --rm --env-file api.env ezitutor-api node dist/scripts/seed.js --lists-only
```

Make the first admin:

```bash
docker run --rm --env-file api.env -e ADMIN_PASSWORD='a long password' ezitutor-api node dist/scripts/create-admin.js you@example.com "Your Name"
```

Then start both containers. The API uses port 4000 (health check `/health`) and the website port 3000.

## Before launch

- Ask a lawyer to complete the privacy policy and terms. The current text is a draft.
- Turn on daily database backups and test a restore.
- Send a real SMS and email, and upload a real photo and document.
- `/api/docs` is public. It shows the API's shape and no data. Block it at your proxy if you prefer.
