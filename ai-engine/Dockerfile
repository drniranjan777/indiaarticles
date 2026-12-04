# Build context is the repo root (see docker-compose.yml).
FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /app
COPY pnpm-workspace.yaml package.json ./
COPY ai-engine/package.json ./ai-engine/package.json
RUN pnpm install --filter @india-articles/ai-engine...
COPY ai-engine ./ai-engine
RUN pnpm --filter @india-articles/ai-engine build

FROM node:22-alpine AS runtime
RUN corepack enable
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/pnpm-workspace.yaml /app/package.json ./
COPY --from=build /app/ai-engine ./ai-engine
COPY --from=build /app/node_modules ./node_modules
CMD ["pnpm", "--filter", "@india-articles/ai-engine", "start"]
