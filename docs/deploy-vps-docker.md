# Deploy on a VPS with Docker
Needs a Linux server with 2 GB RAM, Docker with Compose, and a domain pointing to it.

1. Copy the project to the server, then `cp .env.example .env`.
2. Set `MYSQL_PASSWORD` and `MYSQL_ROOT_PASSWORD` (letters and digits), `APP_URL=https://erp.yourdomain.com`
   and your SMS settings.
3. `docker compose up -d --build` (the app applies database migrations on start).
4. Create the owner: `docker compose exec app npm run create-owner`, then sign in and set your own
   password and PIN (see HowToSetup.md, First admin login). Do this straight away.
5. HTTPS with Caddy (`/etc/caddy/Caddyfile`), then `sudo systemctl reload caddy`:
   ```
   erp.yourdomain.com {
       reverse_proxy 127.0.0.1:3000
   }
   ```
6. Back up daily:
   `docker compose exec -T db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysqldump -uroot --single-transaction erp' > backup.sql`
