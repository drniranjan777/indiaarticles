# Build context is the repo root (see docker-compose*.yml).
FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /app
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY backend/package.json ./backend/package.json
RUN pnpm install --filter @india-articles/backend... --frozen-lockfile
COPY backend ./backend
RUN pnpm --filter @india-articles/backend prisma:generate \
  && pnpm --filter @india-articles/backend build

FROM node:22-alpine AS runtime
RUN corepack enable
WORKDIR /app
ENV NODE_ENV=production
# wget (busybox) is used by the healthcheck.
COPY --from=build /app/pnpm-workspace.yaml /app/package.json /app/pnpm-lock.yaml ./
COPY --from=build /app/backend ./backend
COPY --from=build /app/node_modules ./node_modules
# Drop privileges: run as the built-in unprivileged `node` user.
RUN chown -R node:node /app
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=40s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${BACKEND_PORT:-4000}/${API_PREFIX:-api/v1}/health" || exit 1
# Runs pending migrations then starts the API.
CMD ["sh", "-c", "pnpm --filter @india-articles/backend prisma:deploy && pnpm --filter @india-articles/backend start:prod"]
