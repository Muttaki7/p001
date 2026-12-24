# How to set up

## Requirements
Node.js 22.12 or newer, MySQL 8, internet access for `npm ci`.

## 1. Create the database
In the MySQL shell, with your own password:
```sql
CREATE DATABASE erp CHARACTER SET utf8mb4;
CREATE USER 'erp'@'localhost' IDENTIFIED BY '<password>';
GRANT ALL ON erp.* TO 'erp'@'localhost';
```

## 2. Configure and build
```bash
cp .env.example .env        # Windows: copy .env.example .env
# edit .env: DATABASE_URL (URL-encode symbols in the password)
npm ci
npm run build
npm run db:migrate
npm run db:seed             # demo data; prints the login once
npm start                   # http://localhost:3000
```

## Demo accounts
All share the password and PIN printed by the seed.

| Email (@example.com) | Role | Department |
|---|---|---|
| owner | Owner | all |
| manager | Department Manager | Sales |
| staff | Staff (SMS code) | Sales |
| buyer | Department Manager | Procurement |
| warehouse | Department Manager | Warehouse |
| auditor | Auditor | read-only |

For the SMS account, read the code with `npm run sms:outbox`.

## Real use (no demo data)
Skip the seed and run, with your own values:
```bash
OWNER_EMAIL=you@company.com OWNER_PASSWORD='<10+ characters>' OWNER_PIN='<6 digits>' npm run create-owner
```
Then add departments and users on the Users screen, and set the company name under Settings.

## SMS gateway
Set `SMS_PROVIDER=http`, `SMS_HTTP_URL` and `SMS_HTTP_TOKEN`. The app sends
`POST {"to": "...", "message": "..."}` with a Bearer token. If your provider uses
another format, change `src/lib/sms.ts`.

## AI analysis and assistant
**AI Analysis** (forecasts, unusual entries, stock risk, top sellers, late approvals) is
calculated by the app itself. It needs no key and no paid service.

The **assistant** (questions in plain language) is optional and needs a language model
behind an OpenAI-compatible API. Set in `.env`, then restart:

| Option | AI_BASE_URL | AI_API_KEY | AI_MODEL |
|---|---|---|---|
| Ollama on the same machine (free) | `http://localhost:11434/v1` | empty | a model you pulled |
| OpenAI (paid) | `https://api.openai.com/v1` | your key | a chat model name |

With Docker Compose, `localhost` means the container; use an address it can reach.
With a hosted provider, questions and summary figures (totals and product names) leave
your server. Employee, salary and customer details are not sent.

## Tests
`TEST_DATABASE_URL` must name a separate database; **it is wiped**.
```bash
npm test
npx playwright install chromium
npm run test:e2e
```

## Screenshots and cover
With the seeded app running and `SEED_PASSWORD` / `SEED_PIN` in `.env`:
```bash
npm run screenshots && npm run cover
```

## Android APK (Linux or WSL)
```bash
sudo apt install aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 default-jdk
npm run apk                 # android/build/erp.apk
```
On first start the app asks for your server address (https, or a private network
http address for testing). The build is signed with a local test key; for release set
`KEYSTORE` and `KEYSTORE_PASS`. This minimal build is for direct installation; Google
Play needs an app bundle built with the full Android SDK.
