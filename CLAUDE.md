# Guide for AI coding tools

## Architecture
Next.js 16 App Router, TypeScript, Prisma 7, MySQL 8. All commands run in `Node Project/`.
Screens call server actions, actions call services, services check access and use Prisma.

## Folder map (inside `Node Project/`)
- `src/app` screens, server actions, the CSV export route
- `src/services` business rules and all database writes
- `src/modules` record type definitions that drive the list, form and view screens
- `src/lib` access rules, sessions, passwords, SMS, AI, demo switch
- `src/proxy.ts` security headers
- `prisma` schema and numbered SQL migrations
- `android` APK shell
- `tests` unit, integration and browser tests

`database/schema.sql` and `database/seed.sql` (project root) are exports of the same schema and demo data.

## Conventions
- Access rules live in `src/lib/permissions.ts`. Every change goes through a service that
  checks login, role and ownership. Never query records from a page without `readScope`.
- Only sign-in and account registration accept anonymous writes.
- New record type: table in `prisma/schema.prisma`, a new numbered SQL file in
  `prisma/migrations`, a definition in `src/modules`, tests, and update `database/schema.sql`.
- Never edit an applied migration. Never commit `.env` or keys.

## Tests
Set `TEST_DATABASE_URL` to a database that may be wiped, then:
`npm run typecheck && npm test && npm run test:e2e`
(first time: `npx playwright install chromium`).
