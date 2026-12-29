# Contexto de construcción: raíz del repositorio
FROM node:24-bookworm-slim AS build
RUN corepack enable
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY api/package.json api/
COPY web/package.json web/
COPY packages packages
RUN pnpm install --frozen-lockfile --filter web
COPY web web
# Vacío: la web y la API comparten origen (nginx hace de proxy)
ENV VITE_API_URL=""
RUN pnpm --filter web build

FROM nginx:stable-alpine
COPY web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/web/dist /usr/share/nginx/html
