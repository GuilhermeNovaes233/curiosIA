# Build context: the repository root
#   docker build -f backend/Dockerfile .
# Configurable base image: --build-arg NODE_IMAGE=public.ecr.aws/docker/library/node:22-alpine
ARG NODE_IMAGE=node:22-alpine

FROM ${NODE_IMAGE} AS base
RUN corepack enable
WORKDIR /repo

FROM base AS build
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json ./
COPY packages ./packages
COPY backend ./backend
RUN pnpm install --frozen-lockfile --filter @curiosia/backend...
RUN pnpm --filter @curiosia/backend... build
# production dependencies only, with workspace packages bundled in
RUN pnpm deploy --filter @curiosia/backend --prod /out

FROM ${NODE_IMAGE}
ENV NODE_ENV=production PORT=3001
WORKDIR /app
COPY --from=build --chown=node:node /out/node_modules ./node_modules
COPY --from=build --chown=node:node /out/package.json ./package.json
COPY --from=build --chown=node:node /repo/backend/dist ./dist
USER node
EXPOSE 3001
CMD ["node", "dist/main.js"]
