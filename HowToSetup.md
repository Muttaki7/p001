# How to set up

Two ways: **A. VPS or local machine** and **B. Docker**.

## A. VPS or local machine
Needs Node.js 22.12 or newer, MySQL 8 and internet access for `npm ci`.

### 1. Create the database
In the MySQL shell, with your own password:
```sql
CREATE DATABASE erp CHARACTER SET utf8mb4;
CREATE USER 'erp'@'localhost' IDENTIFIED BY '<password>';
GRANT ALL ON erp.* TO 'erp'@'localhost';
```

### 2. Configure, build, run
```bash
cd "Node Project"
cp ../.env.example .env          # Windows: copy ..\.env.example .env
# edit .env: DATABASE_URL and APP_URL
npm ci
npm run build
npm run db:migrate               # creates the tables
npm run db:seed                  # demo data (skip for real use)
npm start                        # http://localhost:3000
```
Instead of `db:migrate` and `db:seed` you can load the SQL files from the project root
into the empty database:
```bash
mysql -u erp -p erp < ../database/schema.sql
mysql -u erp -p erp < ../database/seed.sql     # optional demo data
```

To keep it running on a server use a process manager (for example `pm2 start npm --name erp -- start`)
behind a reverse proxy with HTTPS (see [docs/deploy-vps-docker.md](docs/deploy-vps-docker.md), step 5).

## B. Docker
From the project root:
```bash
cp .env.example .env             # set MYSQL_PASSWORD, MYSQL_ROOT_PASSWORD, APP_URL
docker compose up -d --build     # tables are created on start
docker compose exec app npm run db:seed        # demo data, or:
docker compose exec app npm run create-owner   # no demo data
```

## First admin login
`npm run db:seed` and `npm run create-owner` both create:

| Email | Password | PIN (second step) |
|---|---|---|
| admin@example.com | Admin123 | 123456 |

These values are public, so the app makes you set a new password and PIN at first sign-in.
To start with your own values instead, set `OWNER_EMAIL`, `OWNER_PASSWORD` (10+ characters)
and `OWNER_PIN` before `create-owner`.

The seed also creates `manager`, `staff` (SMS code), `buyer`, `warehouse` and `auditor`
(all `@example.com`) with `SEED_PASSWORD` / `SEED_PIN`, printed once if empty. With `seed.sql`
their passwords are unknown; set them on the Users screen.

## Accounts
"Create an account" on the sign-in page creates an inactive account. The Owner opens
**Users**, chooses a role and department, keeps **Active** ticked and saves.

## Branding
- Company name, currency and time zone: **Settings** screen.
- Browser title and theme colour: `Node Project/src/app/layout.tsx`.
- Colours: variables at the top of `Node Project/src/app/globals.css`.
- Icons: `Node Project/public/*.png` and `manifest.webmanifest`;
  Android icon in `Node Project/android/res`.

## Public demo (for a marketplace listing)
Use a separate server and database with demo data only.

**One command** (Linux server with Docker and Compose, a domain pointing to it, ports 80 and 443 free):
```bash
bash deploy-demo.sh demo.yourdomain.com           # add --reset to reload the demo data
```
It writes `.env` with random database passwords, starts the app with HTTPS and loads the demo data.

**Or by hand:**
1. Set `DEMO_MODE="true"` and `APP_URL="https://your-demo-address"`. HTTPS is required:
   without it, sign-in does not work inside a frame.
2. Start the app and run `npm run db:seed`.
3. Give the marketplace `admin@example.com` / `Admin123` (PIN `123456`, also shown on screen).

In demo mode the sign-in page shows the demo login, only vibe96.com may frame the app, the
Vibe96 demo script is loaded, the shared admin cannot be locked or changed, and no real SMS
is sent. Visitors can still change demo records, so recreate the database from time to time.
Do not add a proxy header `X-Frame-Options` on the demo.

## SMS gateway
Set `SMS_PROVIDER=http`, `SMS_HTTP_URL` and `SMS_HTTP_TOKEN`. The app sends
`POST {"to": "...", "message": "..."}` with a Bearer token. If your provider differs,
change `Node Project/src/lib/sms.ts`.

## AI analysis and assistant
AI Analysis is calculated by the app and needs no key. The assistant is optional: set
`AI_BASE_URL`, `AI_MODEL` and `AI_API_KEY` (for Ollama: `http://localhost:11434/v1`, key empty).
With a hosted provider, questions and summary figures leave your server.

## Tests
In `Node Project/`; `TEST_DATABASE_URL` must name a separate database, which is **wiped**.
```bash
npm test
npx playwright install chromium
npm run test:e2e
```

## Screenshots
With a seeded app running (not demo mode) and the admin's first sign-in change cleared:
`npm run screenshots && npm run cover`.

## Android APK (Linux or WSL)
```bash
sudo apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 default-jdk
npm run apk                      # android/build/erp.apk
```
The app asks for your server address on first start. It is signed with a local test key;
for release set `KEYSTORE` and `KEYSTORE_PASS`.
