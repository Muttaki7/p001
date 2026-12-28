# Changelog

## 1.1.0 - 2026-12-24
### Fixed
- Docker image build no longer fails for lack of `DATABASE_URL`
### Added
- "Create an account" page; new accounts wait for Owner approval
- Initial administrator `admin@example.com`, with a forced password and PIN change
- `DEMO_MODE` for a public demo: demo login shown, framing allowed for vibe96.com,
  Vibe96 demo script, protected shared admin, no real SMS
- `deploy-demo.sh` and `docker-compose.demo.yml`: one-command HTTPS demo
- `database/schema.sql` and `database/seed.sql`
- `.env.example`, `CLAUDE.md`, `CHANGELOG.md`, `LICENSE-NOTE.md`
### Changed
- Application code moved into `Node Project/`
- The demo owner is now `admin@example.com`
- Security headers are set at run time (`src/proxy.ts`)

## 1.0.0
- Finance, sales, purchasing, inventory, HR, dashboard, approvals, roles, two-step
  sign-in, audit log, AI analysis, optional assistant, installable web app, Android APK source
