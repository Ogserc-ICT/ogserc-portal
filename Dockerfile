# Production image for the OGSERC portal. Runs on any host with Docker.
# Build:  docker build -t ogserc-portal .
# Run:    docker run --env-file .env -p 3000:3000 ogserc-portal

FROM node:22-alpine AS base
RUN apk add --no-cache libc6-compat && corepack enable
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# 1. Install dependencies from the lockfile only.
FROM base AS deps
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# 2. Build the app as a self-contained ("standalone") server.
FROM base AS builder
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_OUTPUT=standalone
# Placeholders so the config loads during the build. Nothing connects to a database here;
# real values are supplied at run time.
ENV DATABASE_URL=postgres://build:build@localhost:5432/build \
    PAYLOAD_SECRET=build-time-placeholder-not-a-secret
# "off" only for a host whose CPU cannot run sharp (D-056). Next.js reads it at build time.
ARG IMAGE_PROCESSING=on
ENV IMAGE_PROCESSING=${IMAGE_PROCESSING}
# Umami website ID for visitor statistics (D-077). Not a secret: it appears in every page. Static
# pages are rendered here, so it is needed at build time; empty leaves statistics off.
ARG UMAMI_WEBSITE_ID=
ENV UMAMI_WEBSITE_ID=${UMAMI_WEBSITE_ID}
# Public address for canonical links, link previews, robots.txt and sitemap.xml, which are built
# here (D-078). Required: the build stops without it rather than point search engines at localhost.
ARG SITE_URL
ENV SITE_URL=${SITE_URL}
RUN pnpm build

# 3. Small runtime image, running as a non-root user.
FROM node:22-alpine AS runner
WORKDIR /app
# Node gives each address of a server 250ms to connect, which is less than Microsoft Graph needs from
# OGSERC's VPS, so contact form messages failed. Allow 2 seconds (D-159).
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    NODE_OPTIONS=--network-family-autoselection-attempt-timeout=2000 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
# The photographs the real-content migration uploads at first start (src/migrations/20261124_103400_real_content.ts,
# D-096). Read once by the migration; pages are served from the CMS's copies.
COPY --from=builder --chown=nextjs:nodejs /app/src/assets ./src/assets

USER nextjs
EXPOSE 3000

# On startup, before taking requests, pending database migrations run (Payload prodMigrations) and
# the schema is verified; the server exits with code 1 if it is incomplete (docs/RUNBOOK.md Section 3).
CMD ["node", "server.js"]
