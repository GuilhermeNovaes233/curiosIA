terraform {
  required_version = ">= 1.10"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  # Estado remoto no bucket criado pelo bootstrap. O bucket é informado no init:
  #   terraform init -backend-config="bucket=<nome-do-bucket-de-estado>"
  backend "s3" {
    key          = "ambientes/prod/terraform.tfstate"
    region       = "sa-east-1"
    encrypt      = true
    use_lockfile = true
  }
}

provider "aws" {
  region = "sa-east-1"
  default_tags {
    tags = {
      Projeto       = "CuriosIA"
      Ambiente      = "prod"
      GerenciadoPor = "terraform"
    }
  }
}

module "plataforma" {
  source = "../../modules/plataforma"

  nome               = "curiosia-prod"
  ambiente           = "prod"
  cidr               = "10.30.0.0/16"
  repositorio_github = var.repositorio_github
  dominio            = var.dominio
  zona_route53_id    = var.zona_route53_id

  banco_multi_az        = false
  banco_dias_backup     = 14
  protecao_exclusao     = true
  origens_extras_cursos = []
}
