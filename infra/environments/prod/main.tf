terraform {
  required_version = ">= 1.10"
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  # Remote state in the bucket created by bootstrap. The bucket is passed at init:
  #   terraform init -backend-config="bucket=<state-bucket-name>"
  backend "s3" {
    key          = "environments/prod/terraform.tfstate"
    region       = "sa-east-1"
    encrypt      = true
    use_lockfile = true
  }
}

provider "aws" {
  region = "sa-east-1"
  default_tags {
    tags = {
      Project     = "CuriosIA"
      Environment = "prod"
      ManagedBy   = "terraform"
    }
  }
}

module "platform" {
  source = "../../modules/platform"

  name              = "curiosia-prod"
  environment       = "prod"
  cidr              = "10.30.0.0/16"
  github_repository = var.github_repository
  domain            = var.domain
  route53_zone_id   = var.route53_zone_id
  admin_users       = var.admin_users

  db_multi_az                = false
  db_backup_retention_days   = 14
  deletion_protection        = true
  extra_course_frame_origins = []
}
