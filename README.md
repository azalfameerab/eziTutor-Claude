# eziTutor

Parents in Pakistan find tutors. Tutors make profiles that an admin checks before they go live.

| Folder                   | What it is                                                        |
| ------------------------ | ----------------------------------------------------------------- |
| `apps/web`               | Website (Next.js)                                                 |
| `apps/api`               | REST API (NestJS, Prisma, PostgreSQL)                             |
| `packages/contracts`     | Validation rules (zod) and types for every API call               |
| `packages/core`          | Business rules: contact sharing, profile completion, formatting   |
| `packages/api-client`    | Typed API client with token refresh, for web and React Native     |
| `packages/hooks`         | React hooks for data, session and forms, for web and React Native |
| `packages/i18n`          | All text. English now, ready for Urdu and right-to-left           |
| `packages/design-tokens` | Colours and corner sizes                                          |

## Start

You need Node 22 (22.12 or newer), pnpm 10 and Docker (or your own PostgreSQL 16+).

```bash
pnpm install
```

```bash
cp apps/api/.env.example apps/api/.env && cp apps/web/.env.example apps/web/.env.local
```

```bash
docker compose up -d postgres
```

```bash
pnpm build && pnpm db:deploy && pnpm db:seed
```

```bash
pnpm dev
```

- Website: http://localhost:3000
- API documentation: http://localhost:4000/api/docs (JSON at `/api/docs.json`)

SMS codes and emails are printed in the API terminal during development.

### Sample accounts

The password is `password123` for all of them.

| Account                                       | What to know           |
| --------------------------------------------- | ---------------------- |
| `admin@example.com`                           | Admin                  |
| `parent1@example.com`                         | Contact sharing is off |
| `parent2@example.com`                         | Contact sharing is on  |
| `tutor1@example.com` to `tutor10@example.com` | Live profiles          |
| `tutor11@example.com`, `tutor12@example.com`  | Waiting for approval   |

## Checks

| Command          | What it does                                                            |
| ---------------- | ----------------------------------------------------------------------- |
| `pnpm lint`      | Code rules                                                              |
| `pnpm typecheck` | Types                                                                   |
| `pnpm test`      | Unit tests                                                              |
| `pnpm test:e2e`  | API tests on real PostgreSQL. Makes its own `ezitutor_test_*` databases |

## More

- [Run and test each step](docs/testing.md)
- [How it works: privacy rules, security, Urdu, mobile, later features](docs/architecture.md)
- [Deploy on Vercel](docs/vercel.md)
- [Deploy with Docker](docs/deployment.md)
