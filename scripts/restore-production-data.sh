#!/usr/bin/env bash
set -Eeuo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_FILE="$ROOT_DIR/.env.production"
COMPOSE_FILE="$ROOT_DIR/compose.production.yaml"
DUMP_FILE="${1:-}"

if [[ -z "$DUMP_FILE" ]]; then
  printf 'Usage: %s <database-dump>\n' "$0" >&2
  exit 2
fi

if [[ "$DUMP_FILE" != /* ]]; then
  DUMP_FILE="$PWD/$DUMP_FILE"
fi

if [[ ! -s "$DUMP_FILE" ]]; then
  printf 'Database dump not found or empty: %s\n' "$DUMP_FILE" >&2
  exit 1
fi

if [[ ! -f "$ENV_FILE" ]]; then
  printf 'Production environment file not found: %s\n' "$ENV_FILE" >&2
  exit 1
fi

COMPOSE=(docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE")

"${COMPOSE[@]}" config -q
"${COMPOSE[@]}" up -d --wait postgres

table_count="$(
  "${COMPOSE[@]}" exec -T postgres sh -ec \
    'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -Atc "SELECT count(*) FROM pg_tables WHERE schemaname = current_schema()"'
)"

if [[ ! "$table_count" =~ ^[0-9]+$ ]]; then
  printf 'Could not determine whether the production database is empty.\n' >&2
  exit 1
fi

if [[ "$table_count" -ne 0 ]]; then
  printf 'Refusing to restore: the production database already contains tables.\n' >&2
  exit 1
fi

"${COMPOSE[@]}" exec -T postgres pg_restore --list < "$DUMP_FILE" > /dev/null
"${COMPOSE[@]}" exec -T postgres sh -ec \
  'pg_restore --single-transaction --exit-on-error --no-owner --no-acl -U "$POSTGRES_USER" -d "$POSTGRES_DB"' \
  < "$DUMP_FILE"

printf 'Local database restored. Starting the production stack...\n'
bash "$ROOT_DIR/scripts/production.sh" deploy

printf 'Initial data import completed successfully.\n'
