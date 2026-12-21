FROM node:24-bookworm-slim AS base

ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app
RUN apt-get update \
    && apt-get install --no-install-recommends -y openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

FROM base AS deps
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma/schema.prisma ./prisma/
# postinstall generates the Linux Prisma Client without a live database.
RUN --mount=type=cache,target=/root/.npm \
    DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build npm ci --include=dev --no-audit --no-fund

FROM deps AS migrator
COPY prisma/migrations ./prisma/migrations
COPY scripts/first-admin.sql ./scripts/
USER node
CMD ["sh", "-ec", "./node_modules/.bin/prisma migrate deploy && ./node_modules/.bin/prisma db execute --file scripts/first-admin.sql"]

FROM deps AS tools
COPY tsconfig.json ./
COPY scripts/bootstrap-account.ts ./scripts/
COPY src/lib ./src/lib
COPY src/modules/auth ./src/modules/auth
USER node
CMD ["npm", "run", "auth:bootstrap-admin"]

FROM deps AS builder
COPY next.config.ts tsconfig.json ./
COPY src ./src
COPY public ./public
RUN DATABASE_URL=postgresql://build:build@127.0.0.1:5432/build \
    AUTH_SECRET=build-only-placeholder-secret-not-for-runtime \
    NEXTAUTH_URL=http://localhost:3000 npm run build

FROM base AS runner
ENV NODE_ENV=production \
    HOSTNAME=0.0.0.0 \
    PORT=3000 \
    QUESTION_IMAGE_DIR=/var/lib/cccd/question-images

# Preserve the owner used by existing question_images volumes.
RUN groupadd --system --gid 1001 nodejs \
    && useradd --system --uid 1001 --gid nodejs --home-dir /app nextjs \
    && install -d -o nextjs -g nodejs /var/lib/cccd/question-images /app/.next/cache

COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
