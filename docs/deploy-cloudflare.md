# Deploy on Cloudflare (Workers / Pages with a deploy command)

The app runs on Cloudflare Workers via the OpenNext Cloudflare adapter
(`@opennextjs/cloudflare`). It needs a MySQL 8 database reached through
Hyperdrive; Workers cannot connect to a plain `127.0.0.1` database.

## 1. Create a MySQL database and a Hyperdrive configuration

Use any MySQL 8 host reachable from the internet (or Cloudflare's private
network), with TLS enabled (Hyperdrive requires TLS). Create a Hyperdrive:

```sh
npx wrangler hyperdrive create p001-erp-db \
  --connection-string="mysql://USER:PASSWORD@DB_HOST:3306/erp"
```

Copy the printed Hyperdrive ID.

## 2. Connect the GitHub repository in Cloudflare

In the Cloudflare dashboard, use **Workers & Pages > Create > Pages > Connect
to Git** (or edit the existing `p001` project) and set:

- **Production branch:** `main`
- **Build command:** `npm run build` (or `npm run cf:build`)
- **Deploy command:** `npx wrangler deploy`
- **Root directory:** `/` (the `wrangler.jsonc` file is at the repository root, and
  its `name` must match the Cloudflare Worker/Pages project name, `p001`)

`npm run build` runs `prisma generate`, `next build` and the OpenNext Cloudflare
build, producing `.open-next/worker.js` and `.open-next/assets` that
`wrangler deploy` expects. Do **not** run a bare `npx wrangler deploy` without
the build step — that causes `Could not detect a directory containing static
files`.

## 3. Configure bindings and secrets

In the project's **Settings > Variables and Secrets**:

- Add a **Hyperdrive** binding with variable name `HYPERDRIVE` and the ID from
  step 1. (Alternatively uncomment the `hyperdrive` entry in `wrangler.jsonc`
  with that ID.)
- Add the secret `APP_URL` = your `https://...workers.dev` or custom domain.
- Add `SMS_PROVIDER` (`outbox` or `http`), and `SMS_HTTP_URL` / `SMS_HTTP_TOKEN`
  if using an HTTP SMS gateway.
- Add `AI_BASE_URL`, `AI_MODEL`, `AI_API_KEY` only if you use the optional AI
  assistant.

The Hyperdrive binding supplies the database connection string at runtime, so
`DATABASE_URL` is not required in Cloudflare. `DATABASE_CA_CERT` must not be
set when using Hyperdrive (Hyperdrive handles TLS to the origin).

## 4. Apply migrations and create the owner

Migrations and the owner script need a direct connection to MySQL, not the
Worker. Run them once from a machine that can reach the database:

```sh
DATABASE_URL="mysql://USER:PASSWORD@DB_HOST:3306/erp" npm run db:migrate
DATABASE_URL="mysql://USER:PASSWORD@DB_HOST:3306/erp" \
  OWNER_EMAIL=you@company.com OWNER_PASSWORD='<10+ chars>' OWNER_PIN='<6 digits>' \
  npm run create-owner
```

Redeploy after adding the Hyperdrive binding so the Worker picks it up.

## Local development and direct deploy

```sh
cp .env.example .env     # set DATABASE_URL to a local MySQL 8 database
npm run dev              # Next.js dev server on http://localhost:3000
npm run cf:deploy        # build and deploy directly (requires `npx wrangler login`)
```

If your Cloudflare account only has the free Workers plan, note that the
bundled Worker is about 2.6 MB compressed (within the 3 MB free limit).
