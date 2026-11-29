# Recursos da conta, criados uma única vez, antes dos ambientes:
# - bucket S3 que guarda o estado do Terraform dos ambientes
# - provedor OIDC do GitHub (um por conta AWS)
# - orçamento com alerta de custo por e-mail
#
# Este stack usa estado local (terraform.tfstate nesta pasta). Guarde esse arquivo
# em local seguro ou apague-o depois: os recursos aqui mudam raramente.

terraform {
  required_version = ">= 1.10"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region = "sa-east-1"
  default_tags {
    tags = {
      Projeto       = "CuriosIA"
      GerenciadoPor = "terraform"
      Stack         = "bootstrap"
    }
  }
}

variable "nome_bucket_estado" {
  description = "Nome globalmente único do bucket de estado, ex.: curiosia-terraform-estado-123456789012"
  type        = string
}

variable "email_alerta_custos" {
  description = "E-mail que recebe os alertas do orçamento"
  type        = string
}

variable "orcamento_mensal_usd" {
  description = "Limite mensal de gastos da conta, em dólares"
  type        = number
  default     = 150
}

# ---------- estado do Terraform ----------
resource "aws_s3_bucket" "estado" {
  bucket = var.nome_bucket_estado

  lifecycle {
    prevent_destroy = true
  }
}

resource "aws_s3_bucket_versioning" "estado" {
  bucket = aws_s3_bucket.estado.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "estado" {
  bucket = aws_s3_bucket.estado.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_s3_bucket_public_access_block" "estado" {
  bucket                  = aws_s3_bucket.estado.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_lifecycle_configuration" "estado" {
  bucket = aws_s3_bucket.estado.id
  rule {
    id     = "versoes-antigas"
    status = "Enabled"
    filter {}
    noncurrent_version_expiration {
      noncurrent_days = 90
    }
    abort_incomplete_multipart_upload {
      days_after_initiation = 7
    }
  }
}

# ---------- GitHub Actions sem chaves de acesso (OIDC) ----------
resource "aws_iam_openid_connect_provider" "github" {
  url            = "https://token.actions.githubusercontent.com"
  client_id_list = ["sts.amazonaws.com"]
}

# ---------- alerta de custos ----------
resource "aws_budgets_budget" "mensal" {
  name         = "curiosia-mensal"
  budget_type  = "COST"
  limit_amount = tostring(var.orcamento_mensal_usd)
  limit_unit   = "USD"
  time_unit    = "MONTHLY"

  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 80
    threshold_type             = "PERCENTAGE"
    notification_type          = "ACTUAL"
    subscriber_email_addresses = [var.email_alerta_custos]
  }

  notification {
    comparison_operator        = "GREATER_THAN"
    threshold                  = 100
    threshold_type             = "PERCENTAGE"
    notification_type          = "FORECASTED"
    subscriber_email_addresses = [var.email_alerta_custos]
  }
}

output "bucket_estado" {
  value = aws_s3_bucket.estado.bucket
}

output "github_oidc_arn" {
  value = aws_iam_openid_connect_provider.github.arn
}
