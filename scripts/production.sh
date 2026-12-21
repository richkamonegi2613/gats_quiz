#!/usr/bin/env bash
set -Eeuo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
umask 077
if [[ ${1:-} == init ]]; then
  domain=${2:-}
  if [[ ! $domain =~ ^([a-zA-Z0-9]([a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$ || $domain == example.com ]]; then
    echo 'Cần tên miền thật, không có https:// hoặc đường dẫn.' >&2
    exit 2
  fi
  password=$(openssl rand -hex 32)
  secret=$(openssl rand -hex 32)
  set -C
  cat > .env.production <<ENV
DOMAIN=$domain
NEXTAUTH_URL=https://$domain
POSTGRES_DB=driving_exam
POSTGRES_USER=driving_exam
POSTGRES_PASSWORD=$password
AUTH_SECRET=$secret
QUESTION_IMAGE_DIR=/var/lib/cccd/question-images
ENV
  echo 'Đã tạo .env.production. Hãy lưu bản sao ở nơi an toàn.'
  exit
fi

compose=(docker compose --env-file .env.production -f compose.production.yaml)
"${compose[@]}" config -q

case "${1:-}" in
  deploy)
    "${compose[@]}" build app migrate
    "${compose[@]}" run --rm --no-deps -T caddy caddy validate --config /etc/caddy/Caddyfile
    "${compose[@]}" up -d --wait --wait-timeout 180 app
    # Provision the first administrator before opening the public proxy.
    "${compose[@]}" exec -T postgres sh -ec \
      'psql -X -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
      < scripts/first-admin.sql
    # Refresh the bind mount even when only the Caddyfile changed.
    "${compose[@]}" up -d --no-deps --force-recreate --wait caddy
    "${compose[@]}" ps -a
    ;;
  admin)
    read -rp 'Tên đăng nhập: ' ADMIN_USERNAME
    read -rp 'Họ tên: ' ADMIN_FULL_NAME
    read -rsp 'Mật khẩu (tối thiểu 12 ký tự): ' ADMIN_PASSWORD
    printf '\n'
    read -rsp 'Nhập lại mật khẩu: ' confirmation
    printf '\n'
    if [[ $ADMIN_PASSWORD != "$confirmation" ]]; then
      echo 'Mật khẩu không khớp.' >&2
      exit 2
    fi
    export ADMIN_USERNAME ADMIN_FULL_NAME ADMIN_PASSWORD
    "${compose[@]}" --profile tools run --rm --no-deps -T --build \
      -e ADMIN_USERNAME -e ADMIN_FULL_NAME -e ADMIN_PASSWORD bootstrap-admin
    ;;
  backup)
    mkdir -p backups
    dir=$(mktemp -d "backups/$(date -u +%Y%m%dT%H%M%SZ)-XXXXXX")
    "${compose[@]}" exec -T postgres sh -ec \
      'pg_dump -Fc --no-owner --no-acl -U "$POSTGRES_USER" -d "$POSTGRES_DB"' > "$dir/database.dump"
    "${compose[@]}" exec -T postgres pg_restore --list < "$dir/database.dump" > /dev/null
    "${compose[@]}" exec -T app sh -ec \
      'tar -C "$QUESTION_IMAGE_DIR" -czf - .' > "$dir/images.tar.gz"
    tar -tzf "$dir/images.tar.gz" > /dev/null
    printf 'Đã sao lưu database và ảnh tại %s\n' "$dir"
    ;;
  *)
    exec "${compose[@]}" "$@"
    ;;
esac
