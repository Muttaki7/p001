# Notes for coding agents
- Read SPEC.md, PROGRESS.md and `git log` first.
- Access rules live in `src/lib/permissions.ts`. Every change goes through a service in
  `src/services` that checks login, role and ownership. Never query from a page without `readScope`.
- A new record type: table in `prisma/schema.prisma` + a new numbered SQL file in
  `prisma/migrations`, a definition in `src/modules`, then tests.
- Never edit an applied migration. Never commit `.env` or keys.
- Before committing: `npm run typecheck && npm test && npm run test:e2e`.
