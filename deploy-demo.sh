#!/usr/bin/env bash
# Puts the public demo online on a Linux server with Docker and Compose.
# First point the domain's DNS at this server and open ports 80 and 443.
#   bash deploy-demo.sh demo.yourdomain.com            install or update
#   bash deploy-demo.sh demo.yourdomain.com --reset    also wipe and reload the demo data
set -euo pipefail
cd "$(dirname "$0")"

usage="Usage: bash deploy-demo.sh demo.yourdomain.com [--reset]"
domain="${1:?$usage}"
[[ $domain =~ ^[A-Za-z0-9.-]+\.[A-Za-z]{2,}$ ]] || { echo "$usage" >&2; exit 1; }
[[ ${2:-} == "" || ${2:-} == "--reset" ]] || { echo "$usage" >&2; exit 1; }

# Never turn a real installation into a demo (or wipe it).
if [[ -e .env ]] && ! grep -q '^DEMO_MODE=true$' .env; then
  echo "A .env for a non-demo installation is here. Use a separate folder for the demo." >&2
  exit 1
fi
if [[ ! -e .env ]]; then
  (umask 077; cat > .env <<ENV
DEMO_MODE=true
DEMO_DOMAIN=$domain
APP_URL=https://$domain
MYSQL_PASSWORD=$(openssl rand -hex 24)
MYSQL_ROOT_PASSWORD=$(openssl rand -hex 24)
ENV
  )
else
  sed -i "s|^DEMO_DOMAIN=.*|DEMO_DOMAIN=$domain|; s|^APP_URL=.*|APP_URL=https://$domain|" .env
fi

compose=(docker compose -f docker-compose.yml -f docker-compose.demo.yml)
if [[ ${2:-} == "--reset" ]]; then
  "${compose[@]}" rm -sf app db
  volume=$("${compose[@]}" config --format json | grep -o '"name": *"[^"]*_dbdata"' | cut -d'"' -f4)
  docker volume rm "$volume"
fi
"${compose[@]}" up -d --build

echo "Waiting for the app..."
ready=""
for _ in $(seq 90); do
  if "${compose[@]}" exec -T app node -e "fetch('http://127.0.0.1:3000/login').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))" 2>/dev/null; then
    ready=1; break
  fi
  sleep 2
done
[[ $ready ]] || { echo "The app did not start. See: docker compose logs app" >&2; exit 1; }
"${compose[@]}" exec -T app npm run db:seed

echo
echo "Demo:  https://$domain"
echo "Login: admin@example.com / Admin123 (PIN 123456)"
