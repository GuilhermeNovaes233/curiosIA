# Contexto de build: a raiz do repositório
#   docker build -f backend/Dockerfile .
# Imagem base da galeria pública da AWS (evita o limite de downloads do Docker Hub)
FROM public.ecr.aws/docker/library/node:22-alpine AS base
RUN corepack enable
WORKDIR /repo

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages ./packages
COPY backend ./backend
RUN pnpm install --frozen-lockfile --filter @curiosia/backend...
RUN pnpm --filter @curiosia/backend... build
# só dependências de produção, com os pacotes do workspace embutidos
RUN pnpm deploy --filter @curiosia/backend --prod /saida

FROM public.ecr.aws/docker/library/node:22-alpine
ENV NODE_ENV=production PORT=3001
WORKDIR /app
COPY --from=build --chown=node:node /saida/node_modules ./node_modules
COPY --from=build --chown=node:node /saida/package.json ./package.json
COPY --from=build --chown=node:node /repo/backend/dist ./dist
USER node
EXPOSE 3001
CMD ["node", "dist/main.js"]
