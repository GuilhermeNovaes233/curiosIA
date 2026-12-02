# Infraestrutura da CuriosIA (Terraform, AWS São Paulo)

Tudo roda em `sa-east-1`, para os dados das famílias e escolas ficarem no Brasil e a
latência ser baixa. Nomes de módulos, variáveis e recursos são em inglês.

```
Navegador ──▶ ALB (HTTPS) ──┬─ /api/* ─▶ ECS Fargate: backend (NestJS) ──▶ RDS PostgreSQL (sub-rede privada)
                            │                         └──▶ Cognito (contas e perfis)
                            └─ resto ──▶ ECS Fargate: frontend (Next.js)

Aulas (iframe) ◀── CloudFront ◀── S3 privado (pacotes dos cursos)
GitHub Actions ──OIDC──▶ papel de deploy (ECR, ECS, S3 dos cursos)
```

## Estrutura

```
infra/
├─ bootstrap/          uma vez por conta: bucket do estado, OIDC do GitHub, orçamento
├─ modules/
│  ├─ network/         VPC em 2 zonas, sub-redes, security groups
│  ├─ database/        RDS PostgreSQL 17, senha no Secrets Manager
│  ├─ auth/            Cognito: grupos guardian, teacher, student, admin
│  ├─ containers/      ECR, cluster ECS, ALB, serviços backend e frontend
│  ├─ courses/         S3 + CloudFront para os cursos
│  ├─ ci/              papel de deploy do GitHub (permissões mínimas)
│  └─ platform/        junta tudo; usado pelos ambientes
└─ environments/
   ├─ dev/
   └─ prod/
```

## Primeira vez

Pré-requisitos: Terraform 1.10 ou mais novo, AWS CLI com credenciais de administrador da conta.

### 1. Bootstrap (uma vez por conta)

```bash
cd infra/bootstrap
terraform init
terraform apply \
  -var="state_bucket_name=curiosia-terraform-state-<ID_DA_CONTA>" \
  -var="cost_alert_email=voce@exemplo.com"
```

O ID da conta aparece com `aws sts get-caller-identity`. Depois, confirme o e-mail de
assinatura do alerta de orçamento que a AWS envia.

### 2. Ambiente dev

```bash
cd infra/environments/dev
cp terraform.tfvars.example terraform.tfvars   # confira github_repository e coloque o seu e-mail em admin_users
terraform init -backend-config="bucket=curiosia-terraform-state-<ID_DA_CONTA>"
terraform plan
terraform apply
```

Commite o arquivo `.terraform.lock.hcl` gerado em cada pasta: ele fixa a versão do provedor.

O `apply` cria o Cognito inteiro: user pool, app client, grupos (`guardian`, `teacher`, `student`,
`admin`), o e-mail de convite em português e os administradores de `admin_users`. Cada admin recebe
um e-mail com a senha provisória; no primeiro login no portal, cria a senha definitiva e a API
registra a conta no banco. Professores, escolas e famílias são cadastrados depois, pelo portal admin.

O Cognito envia e-mails pelo serviço próprio, com limite baixo por dia: suficiente para o piloto.
Para volume maior, configure o Amazon SES.

### 3. GitHub

1. Crie os environments `dev` e `prod` no repositório (*Settings → Environments*).
2. Em cada um, crie as variáveis `AWS_DEPLOY_ROLE_ARN` (saída `deploy_role_arn`) e
   `COURSES_BUCKET` (saída `courses_bucket`).
3. No `prod`, ative *Required reviewers*.

### 4. Primeiro deploy

Logo depois do `apply`, os serviços tentam subir com a imagem `:initial`, que ainda não
existe, e ficam reiniciando. É esperado. Rode o workflow **Deploy** (manual, environment `dev`):
ele publica as imagens e os serviços estabilizam. O endereço sai em `terraform output app_url`.

## Domínio e HTTPS

Sem domínio, o ambiente atende em HTTP pelo endereço do ALB, o que serve para começar o
desenvolvimento. Para HTTPS, informe `domain` e `route53_zone_id` no `terraform.tfvars`:
o Terraform cria o certificado no ACM, valida por DNS, ativa HTTPS (TLS 1.2+) e passa a
redirecionar HTTP para HTTPS. **Produção deve sempre ter domínio.**

## Decisões de custo

| Decisão | Economia | Quando rever |
|---|---|---|
| Sem NAT Gateway: tarefas em sub-redes públicas com IP público, aceitando tráfego só do ALB | Evita um dos maiores custos fixos de uma VPC | Se uma auditoria exigir tarefas sem IP público: NAT ou VPC endpoints |
| RDS `db.t4g.micro`, uma zona só | Menor banco gerenciado | Multi-AZ quando houver contrato com escola (`db_multi_az = true`) |
| Fargate 0,25 vCPU / 512 MB, 1 tarefa por app | Mínimo do Fargate | Aumentar `backend_count`, `frontend_count` e CPU com tráfego real |
| Container Insights desligado | Métricas detalhadas têm custo | Ligar em prod quando precisar investigar desempenho |
| Logs com 30 dias de retenção | Menos armazenamento | Aumentar em prod se a política de auditoria pedir |

Os maiores custos fixos são o ALB, o RDS e as duas tarefas Fargate, que cobram por hora mesmo
sem acessos. Simule na [calculadora da AWS](https://calculator.aws/) para `sa-east-1` e ajuste
`monthly_budget_usd` no bootstrap. Para cortar custo do dev, desligue os serviços fora do
horário de trabalho com `backend_count = 0` e `frontend_count = 0`.

## Segurança

Já incluído:

- Banco em sub-rede privada, sem rota para a internet, com SSL obrigatório e criptografia.
- Senha do banco gerada e guardada pelo RDS no Secrets Manager; nenhuma senha no código.
- Security groups em cadeia: internet → ALB → tarefas → banco; o grupo padrão da VPC fica sem regras.
- Cognito sem cadastro público: a API cria as contas, garantindo o consentimento do responsável.
- Imagens imutáveis no ECR, com varredura de vulnerabilidades a cada push.
- Backend com sistema de arquivos somente leitura.
- Cursos em bucket privado, lidos só pelo CloudFront, que só podem ser abertos em iframe pela plataforma.
- Deploy pelo GitHub via OIDC, com papel que não altera infraestrutura.
- Orçamento com alerta por e-mail.

Apontado pela varredura do Checkov e deixado para produção, por custo ou porque só faz sentido
com tráfego real: WAF no ALB e no CloudFront, logs de acesso do ALB, CloudFront e S3, VPC Flow
Logs, chaves KMS próprias (hoje a criptografia usa chaves gerenciadas pela AWS), monitoramento
avançado e Performance Insights do RDS, banco Multi-AZ e retenção de logs de 1 ano.

## Verificação

O workflow de CI roda `terraform fmt -check` e `terraform validate` em `bootstrap`,
`environments/dev` e `environments/prod` a cada pull request. Antes do primeiro `apply`,
rode também o `terraform plan` e leia o que será criado.
