#!/bin/sh
set -e

# Build DATABASE_URL from discrete DB_* variables if DATABASE_URL is not explicitly set
if [ -z "$DATABASE_URL" ] && [ -n "$DB_HOST" ] && [ -n "$DB_USERNAME" ] && [ -n "$DB_DATABASE" ]; then
  DB_PORT="${DB_PORT:-5432}"
  DB_SSLMODE="${DB_SSLMODE:-require}"
  export DATABASE_URL="$(node -e '
    const u = encodeURIComponent(process.env.DB_USERNAME || "");
    const p = encodeURIComponent(process.env.DB_PASSWORD || "");
    const h = process.env.DB_HOST || "";
    const port = process.env.DB_PORT || "5432";
    const db = encodeURIComponent(process.env.DB_DATABASE || "");
    const ssl = encodeURIComponent(process.env.DB_SSLMODE || "require");
    process.stdout.write(`postgresql://${u}:${p}@${h}:${port}/${db}?sslmode=${ssl}`);
  ')"
fi

if [ -n "$DATABASE_URL" ]; then
  echo "[TrustChain] Syncing Prisma schema to database..."
  prisma db push --skip-generate --accept-data-loss=false || echo "[TrustChain] Warning: prisma db push failed; check DATABASE_URL."
else
  echo "[TrustChain] ERROR: DATABASE_URL (or DB_HOST/DB_USERNAME/DB_DATABASE) is not set!"
fi

exec node server.js
