# Contexto de construcción: raíz del repositorio
FROM node:24-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
RUN corepack enable
WORKDIR /app

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY api/package.json api/
COPY web/package.json web/
COPY packages packages
RUN pnpm install --frozen-lockfile --filter api
COPY api api
# URL ficticia: generate y build no se conectan a la base
ENV DATABASE_URL=postgresql://build:build@localhost:5432/build
RUN pnpm --filter api exec prisma generate && pnpm --filter api build

FROM build AS runtime
ENV NODE_ENV=production
WORKDIR /app/api
RUN mkdir -p uploads && chown node:node uploads
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD node -e "fetch('http://127.0.0.1:3000/api/v1/health/ready').then(r=>process.exit(r.ok?0:1),()=>process.exit(1))"
CMD ["node", "dist/server.js"]
