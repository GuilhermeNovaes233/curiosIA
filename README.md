# CuriosIA

Plataforma de ensino de inteligência artificial para crianças e adolescentes.

O código, os identificadores e as rotas são em inglês. Os textos que alunos, famílias e escolas
leem (páginas, conteúdo dos cursos) são em português.

Um repositório, três projetos independentes, cada um com seu próprio deploy:

```
curiosia/
├─ backend/              NestJS (API)          → ECS Fargate, porta 3001, rotas /api/*
├─ frontend/             Next.js (site e portais) → ECS Fargate, porta 3000
├─ infra/                Terraform (AWS São Paulo, sa-east-1)
├─ packages/contracts/   Tipos compartilhados: perfis, manifesto de curso, mensagens aula ↔ plataforma
├─ courses/              Cursos interativos (pacotes estáticos servidos pelo CloudFront)
└─ .github/workflows/    CI (testes, imagens, terraform) e deploy por OIDC
```

## Desenvolvimento local

Requisitos: Node 22 e pnpm 9 (`corepack enable`).

```bash
pnpm install
pnpm build        # contracts, backend e frontend
pnpm test         # testes do backend
pnpm dev          # backend em :3001 e frontend em :3000
```

Copie `backend/.env.example` para `backend/.env` e preencha com os valores do ambiente dev
(saídas do Terraform). Sem as variáveis do Cognito, o backend sobe, mas as rotas protegidas
respondem 503 de propósito: o login falha fechado.

Rotas do backend:

| Rota | Acesso | Para quê |
|---|---|---|
| `GET /api/health` | público | health check do load balancer |
| `GET /api/me` | qualquer usuário logado | dados de quem está logado |
| `GET /api/me/dashboard` | `guardian`, `teacher` ou `admin` | exemplo de rota restrita por perfil |

Perfis (grupos do Cognito): `guardian` (responsável), `teacher` (professor), `student` (aluno) e `admin`.

## Imagens Docker

O contexto de build é a raiz do repositório:

```bash
docker build -f backend/Dockerfile -t curiosia-backend .
docker build -f frontend/Dockerfile -t curiosia-frontend .
```

A imagem base é `node:22-alpine` do Docker Hub. Para usar outra origem, como a galeria pública
da AWS: `--build-arg NODE_IMAGE=public.ecr.aws/docker/library/node:22-alpine`.

## Infraestrutura

Veja [infra/README.md](infra/README.md): ordem de criação, primeiro deploy e decisões de custo.

## Deploy

- **dev:** automático a cada push na `main` que altere `backend/`, `frontend/` ou `packages/`.
  Só o app que mudou é publicado.
- **prod:** manual, em *Actions → Deploy → Run workflow → environment prod*. Configure o
  environment `prod` no GitHub com aprovação obrigatória.

Cada environment do GitHub (`dev`, `prod`) precisa da variável `AWS_DEPLOY_ROLE_ARN`
(saída `deploy_role_arn` do Terraform). Enquanto ela não existir, o deploy termina com um
aviso em vez de falhar. Não há chaves de acesso da AWS guardadas no GitHub.
