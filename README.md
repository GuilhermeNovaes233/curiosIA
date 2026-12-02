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

Requisitos: Node 22, pnpm 9 (`npm install -g pnpm@9`) e Docker Desktop (para o Postgres local).

```bash
pnpm install
docker compose up -d                       # Postgres 17 em localhost:5432
cp backend/.env.example backend/.env       # no Windows: copy backend\.env.example backend\.env
pnpm build                                 # contracts, backend e frontend
pnpm test                                  # testes (os do banco usam o Postgres local)
```

Em dois terminais:

```bash
pnpm --filter @curiosia/backend start      # http://localhost:3001 (aplica as migrações ao subir)
pnpm --filter @curiosia/frontend dev       # http://localhost:3000
```

Sem as variáveis do Cognito, o backend sobe, mas as rotas protegidas respondem 503 de propósito:
o login falha fechado. Sem `DB_HOST`, a API sobe sem banco e as rotas que usam dados respondem 503.

Rotas do backend:

| Rota | Acesso | Para quê |
|---|---|---|
| `GET /api/health` | público | health check do load balancer (não consulta o banco) |
| `GET /api/health/db` | público | o banco está respondendo? |
| `GET /api/me` | qualquer usuário logado | dados de quem está logado |
| `GET /api/me/dashboard` | `guardian`, `teacher` ou `admin` | exemplo de rota restrita por perfil |

Perfis (grupos do Cognito): `guardian` (responsável), `teacher` (professor), `student` (aluno) e `admin`.

## Banco de dados

PostgreSQL 17: RDS na AWS (`infra/modules/database`) e Docker no seu computador
(`docker-compose.yml`). O acesso é pelo [Drizzle ORM](https://orm.drizzle.team/).

- **Modelo:** `backend/src/database/schema.ts`, com usuários (espelho do Cognito), alunos, escolas,
  turmas, vínculos responsável–aluno, consentimentos (LGPD), progresso nas aulas e descobertas.
- **Migrações:** arquivos SQL em `backend/drizzle/`, versionados no Git. A API aplica as pendentes
  ao subir, com uma trava no Postgres para duas tarefas nunca migrarem ao mesmo tempo.

Para mudar o banco:

```bash
# 1. edite backend/src/database/schema.ts
pnpm --filter @curiosia/backend db:generate   # 2. gera backend/drizzle/NNNN_*.sql
# 3. revise o SQL gerado e faça commit junto com o schema
```

O CI falha se o schema mudar sem a migração correspondente. Para aplicar as migrações sem subir a
API: `pnpm --filter @curiosia/backend db:migrate`.

Os testes do banco apagam e recriam o banco de `TEST_DATABASE_URL` (o nome precisa conter "test";
o `docker compose` já cria o `curiosia_test`). Sem essa variável, eles são pulados localmente;
no CI, rodam contra um Postgres 17 de serviço.

Na AWS, a conexão usa TLS verificado com o certificado do RDS (embutido na imagem) e a senha vem
do Secrets Manager.

## Frontend

Telas (rotas em inglês, textos em português):

| Área | Rotas | Quem acessa |
|---|---|---|
| Site | `/`, `/courses`, `/courses/[courseId]`, `/schools`, `/pricing`, `/privacy` | todos |
| Login | `/login` (adultos), `/login/student` (alunos), `/forgot-password` | todos |
| Aluno | `/student`, `/student/warmup` (treino do mouse), `/student/courses/[courseId]`, `/student/discoveries`, `/student/play/[courseId]/[lessonId]` | `student` |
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

**API que as telas usam** (tipos em `packages/contracts`):

| Rota | Quem | Situação |
|---|---|---|
| `GET /api/student/me`, `POST /api/student/progress` | aluno | pronta |
| `GET/POST /api/teacher/classrooms`, `GET /api/teacher/classrooms/:id` | professor | pronta |
| `POST /api/teacher/classrooms/:id/students` (cria a conta no Cognito, devolve a senha provisória uma vez) | professor | pronta |
| `POST /api/teacher/classrooms/:id/students/:studentId/password` (nova senha provisória) | professor | pronta (sem tela ainda) |
| `GET /api/admin/overview`, `GET/POST /api/admin/schools`, `GET/POST /api/admin/users` (convite por e-mail) | admin | pronta |
| `GET/POST /api/guardian/children` (cria a conta do filho com usuário e senha escolhidos e o consentimento), `GET /api/guardian/children/:id`, `POST /api/guardian/children/:id/password` | responsável | pronta |

Erros da API trazem um `code` estável (ex.: `email-taken`, `unknown-lesson`), definido em `ApiErrorBody`.

**Primeiro acesso de admin.** Ninguém se cadastra sozinho, então os admins são criados pelo
Terraform (`admin_users` no `terraform.tfvars`). O Cognito envia o convite por e-mail; no primeiro
login, a API cria o registro no banco. A partir daí, escolas e professores são cadastrados pelo
portal admin.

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

- **dev:** automático a cada push na `main` que altere `backend/`, `frontend/`, `packages/` ou
  `courses/`. Só o que mudou é publicado; cursos novos sobem antes do frontend que aponta para eles.
- **prod:** manual, em *Actions → Deploy → Run workflow → environment prod*. Configure o
  environment `prod` no GitHub com aprovação obrigatória.
- **Cursos:** cada versão vai para `s3://<bucket>/<id>/<version>/` e nunca é sobrescrita (veja
  [courses/README.md](courses/README.md)).

Cada environment do GitHub (`dev`, `prod`) precisa das variáveis `AWS_DEPLOY_ROLE_ARN` (saída
`deploy_role_arn` do Terraform) e `COURSES_BUCKET` (saída `courses_bucket`). Enquanto elas não
existirem, o deploy termina com um aviso em vez de falhar. Não há chaves de acesso da AWS
guardadas no GitHub.
