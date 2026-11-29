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

## Frontend

Telas (rotas em inglês, textos em português):

| Área | Rotas | Quem acessa |
|---|---|---|
| Site | `/`, `/courses`, `/courses/[courseId]`, `/schools`, `/pricing`, `/privacy` | todos |
| Login | `/login` (adultos), `/login/student` (alunos), `/forgot-password` | todos |
| Aluno | `/student`, `/student/courses/[courseId]`, `/student/discoveries`, `/student/play/[courseId]/[lessonId]` | `student` |
| Responsável | `/guardian`, `/guardian/children/new`, `/guardian/children/[childId]`, `/guardian/account` | `guardian` |
| Professor | `/teacher`, `/teacher/classrooms/new`, `/teacher/classrooms/[classroomId]` | `teacher` |
| Admin | `/admin`, `/admin/schools`, `/admin/users`, `/admin/courses` | `admin` |

**Login.** O servidor do Next entra no Cognito (`USER_PASSWORD_AUTH`) e guarda os tokens em
cookies httpOnly; o navegador nunca vê os tokens. O `middleware.ts` renova a sessão e manda quem
não entrou para o login certo. Cada layout e cada página verificam a assinatura do token e o perfil.
Primeiro acesso com senha provisória pede a criação de uma senha nova.

**Modo demonstração.** Rodando `pnpm dev` sem `COGNITO_USER_POOL_ID`/`COGNITO_CLIENT_ID`, a tela
de login mostra botões para entrar como responsável, professor, aluno ou admin, com dados de
exemplo (`frontend/lib/demo.ts`). Num build de produção o modo não existe: sem Cognito, tudo fica
fechado.

**Aulas.** O player abre `COURSES_URL/<curso>/index.html` num iframe e só aceita mensagens dessa
origem (contratos `LessonMessage`/`HostMessage`). Em dev, `/dev-courses` serve a pasta `courses/`.

Variáveis do frontend: `COGNITO_USER_POOL_ID`, `COGNITO_CLIENT_ID`, `AWS_REGION`, `COURSES_URL`,
`APP_URL` e, opcional, `API_URL` (padrão: `APP_URL`, onde o ALB manda `/api/*` para o backend).

**API que as telas usam** (tipos em `packages/contracts`; o backend ainda precisa implementar):

| Rota | Tela |
|---|---|
| `GET /api/student/me`, `POST /api/student/progress` | portal do aluno e player |
| `GET/POST /api/guardian/children`, `GET /api/guardian/children/:id` | portal do responsável |
| `GET/POST /api/teacher/classrooms`, `GET /api/teacher/classrooms/:id`, `POST /api/teacher/classrooms/:id/students` | portal do professor |
| `GET /api/admin/overview`, `GET/POST /api/admin/schools`, `GET/POST /api/admin/users` | admin |

## Demonstração no GitHub Pages

O workflow `Demo on GitHub Pages` publica uma versão estática a cada push na `main`: o site, a aula
e os quatro portais com os dados de exemplo. Não há login nem servidor; os formulários avisam que
nada é salvo. O endereço é `https://<usuário>.github.io/<repositório>/`.

Para gerar localmente:

```bash
pnpm --filter @curiosia/contracts build
pnpm --filter @curiosia/frontend build:static-demo   # resultado em frontend/out
```

Ativação (uma vez): *Settings → Pages → Source: GitHub Actions*. Em repositório privado, o Pages
exige plano pago do GitHub; o site publicado fica público mesmo assim.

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
