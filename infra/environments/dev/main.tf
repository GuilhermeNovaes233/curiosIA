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
    key          = "environments/dev/terraform.tfstate"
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
      Environment = "dev"
      ManagedBy   = "terraform"
    }
  }
}

module "platform" {
  source = "../../modules/platform"

  name              = "curiosia-dev"
  environment       = "dev"
  cidr              = "10.20.0.0/16"
  github_repository = var.github_repository
  domain            = var.domain
  route53_zone_id   = var.route53_zone_id
  admin_users       = var.admin_users

  db_multi_az                = false
  db_backup_retention_days   = 3
  deletion_protection        = false
  extra_course_frame_origins = ["http://localhost:3000"]
}
