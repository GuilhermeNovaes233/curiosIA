# Contexto de build: a raiz do repositório
#   docker build -f frontend/Dockerfile .
# Imagem base da galeria pública da AWS (evita o limite de downloads do Docker Hub)
FROM public.ecr.aws/docker/library/node:22-alpine AS base
RUN corepack enable
WORKDIR /repo

FROM base AS build
ENV NEXT_TELEMETRY_DISABLED=1 NEXT_STANDALONE=true
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages ./packages
COPY frontend ./frontend
RUN pnpm install --frozen-lockfile --filter @curiosia/frontend...
RUN pnpm --filter @curiosia/frontend... build

FROM public.ecr.aws/docker/library/node:22-alpine
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build --chown=node:node /repo/frontend/.next/standalone ./
COPY --from=build --chown=node:node /repo/frontend/.next/static ./frontend/.next/static
COPY --from=build --chown=node:node /repo/frontend/public ./frontend/public
USER node
EXPOSE 3000
CMD ["node", "frontend/server.js"]
