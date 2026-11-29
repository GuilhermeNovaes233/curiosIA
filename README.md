# CuriosIA

Plataforma de ensino de inteligência artificial para crianças e adolescentes.

Um repositório, três projetos independentes, cada um com seu próprio deploy:

```
curiosia/
├─ backend/              NestJS (API)          → ECS Fargate, porta 3001, rotas /api/*
├─ frontend/             Next.js (site e portais) → ECS Fargate, porta 3000
├─ infra/                Terraform (AWS São Paulo, sa-east-1)
├─ packages/contratos/   Tipos compartilhados: perfis, manifesto de curso, mensagens aula ↔ plataforma
├─ cursos/               Cursos interativos (pacotes estáticos servidos pelo CloudFront)
└─ .github/workflows/    CI (testes, imagens, terraform) e deploy por OIDC
```

## Desenvolvimento local

Requisitos: Node 22 e pnpm 9 (`corepack enable`).

```bash
pnpm install
pnpm build        # contratos, backend e frontend
pnpm test         # testes do backend
pnpm dev          # backend em :3001 e frontend em :3000
```

Copie `backend/.env.exemplo` para `backend/.env` e preencha com os valores do ambiente dev
(saídas do Terraform). Sem as variáveis do Cognito, o backend sobe, mas as rotas protegidas
respondem 503 de propósito: o login falha fechado.

Rotas do backend:

| Rota | Acesso | Para quê |
|---|---|---|
| `GET /api/health` | público | health check do load balancer |
| `GET /api/eu` | qualquer usuário logado | dados de quem está logado |
| `GET /api/eu/painel` | responsável, professor ou admin | exemplo de rota restrita por perfil |

## Imagens Docker

O contexto de build é a raiz do repositório:

```bash
docker build -f backend/Dockerfile -t curiosia-backend .
docker build -f frontend/Dockerfile -t curiosia-frontend .
```

A imagem base é `node:22-alpine` do Docker Hub. Para usar outra origem, como a galeria pública
da AWS: `--build-arg IMAGEM_NODE=public.ecr.aws/docker/library/node:22-alpine`.

## Infraestrutura

Veja [infra/README.md](infra/README.md): ordem de criação, primeiro deploy e decisões de custo.

## Deploy

- **dev:** automático a cada push na `main` que altere `backend/`, `frontend/` ou `packages/`.
  Só o app que mudou é publicado.
- **prod:** manual, em *Actions → Deploy → Run workflow → ambiente prod*. Configure o
  environment `prod` no GitHub com aprovação obrigatória.

Cada environment do GitHub (`dev`, `prod`) precisa da variável `AWS_DEPLOY_ROLE_ARN`
(saída `papel_deploy_arn` do Terraform). Não há chaves de acesso da AWS guardadas no GitHub.
