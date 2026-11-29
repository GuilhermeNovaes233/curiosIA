# Infraestrutura da CuriosIA (Terraform, AWS São Paulo)

Tudo roda em `sa-east-1`, para os dados das famílias e escolas ficarem no Brasil e a
latência ser baixa.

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
│  ├─ rede/            VPC em 2 zonas, sub-redes, security groups
│  ├─ banco/           RDS PostgreSQL 17, senha no Secrets Manager
│  ├─ login/           Cognito: grupos responsavel, professor, aluno, admin
│  ├─ containers/      ECR, cluster ECS, ALB, serviços backend e frontend
│  ├─ cursos/          S3 + CloudFront para os cursos
│  ├─ ci/              papel de deploy do GitHub (permissões mínimas)
│  └─ plataforma/      junta tudo; usado pelos ambientes
└─ ambientes/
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
  -var="nome_bucket_estado=curiosia-terraform-estado-<ID_DA_CONTA>" \
  -var="email_alerta_custos=voce@exemplo.com"
```

Confirme o e-mail de assinatura do alerta de orçamento que a AWS envia.

### 2. Ambiente dev

```bash
cd infra/ambientes/dev
cp terraform.tfvars.example terraform.tfvars   # preencha repositorio_github
terraform init -backend-config="bucket=curiosia-terraform-estado-<ID_DA_CONTA>"
terraform fmt -recursive ../..                 # garante a formatação antes do primeiro commit
terraform plan
terraform apply
```

Commite o arquivo `.terraform.lock.hcl` gerado em cada pasta: ele fixa a versão do provedor.

### 3. GitHub

1. Crie os environments `dev` e `prod` no repositório (*Settings → Environments*).
2. Em cada um, crie a variável `AWS_DEPLOY_ROLE_ARN` com a saída `papel_deploy_arn`.
3. No `prod`, ative *Required reviewers*.

### 4. Primeiro deploy

Logo depois do `apply`, os serviços tentam subir com a imagem `:inicial`, que ainda não
existe, e ficam reiniciando. É esperado. Rode o workflow **Deploy** (manual, ambiente `dev`):
ele publica as imagens e os serviços estabilizam. O endereço sai em `terraform output app_url`.

## Domínio e HTTPS

Sem domínio, o ambiente atende em HTTP pelo endereço do ALB, o que serve para começar o
desenvolvimento. Para HTTPS, informe `dominio` e `zona_route53_id` no `terraform.tfvars`:
o Terraform cria o certificado no ACM, valida por DNS, ativa HTTPS (TLS 1.2+) e passa a
redirecionar HTTP para HTTPS. **Produção deve sempre ter domínio.**

## Decisões de custo

| Decisão | Economia | Quando rever |
|---|---|---|
| Sem NAT Gateway: tarefas em sub-redes públicas com IP público, aceitando tráfego só do ALB | Evita um dos maiores custos fixos de uma VPC | Se uma auditoria exigir tarefas sem IP público: NAT ou VPC endpoints |
| RDS `db.t4g.micro`, uma zona só | Menor banco gerenciado | Multi-AZ quando houver contrato com escola (`banco_multi_az = true`) |
| Fargate 0,25 vCPU / 512 MB, 1 tarefa por app | Mínimo do Fargate | Aumentar `quantidade_*` e CPU com tráfego real |
| Container Insights desligado | Métricas detalhadas têm custo | Ligar em prod quando precisar investigar desempenho |
| Logs com 30 dias de retenção | Menos armazenamento | Aumentar em prod se a política de auditoria pedir |

Os maiores custos fixos são o ALB, o RDS e as duas tarefas Fargate, que cobram por hora mesmo
sem acessos. Simule na [calculadora da AWS](https://calculator.aws/) para `sa-east-1` e ajuste
`orcamento_mensal_usd` no bootstrap. Para cortar custo do dev, desligue os serviços fora do
horário de trabalho com `quantidade_backend = 0` e `quantidade_frontend = 0`.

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

## Como esta pasta foi verificada

O código foi escrito sem acesso ao binário do Terraform. Foram feitas: análise de todos os
arquivos HCL, checagem cruzada de variáveis, saídas e referências entre módulos, e varredura
de segurança com o Checkov. O workflow de CI roda `terraform fmt -check` e `terraform validate`
em todo pull request; **rode `terraform validate` e `terraform plan` antes do primeiro `apply`**.
