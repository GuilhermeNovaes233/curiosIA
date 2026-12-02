# Wires together every module of one CuriosIA environment.

locals {
  has_domain = var.domain != null && var.route53_zone_id != null
}

module "network" {
  source = "../network"
  name   = var.name
  cidr   = var.cidr
}

module "database" {
  source                = "../database"
  name                  = var.name
  subnet_ids            = module.network.private_subnet_ids
  security_group_id     = module.network.database_security_group_id
  instance_class        = var.db_instance_class
  multi_az              = var.db_multi_az
  backup_retention_days = var.db_backup_retention_days
  deletion_protection   = var.deletion_protection
}

module "auth" {
  source              = "../auth"
  name                = var.name
  deletion_protection = var.deletion_protection
  admin_users         = var.admin_users
}

# ---------- domain and HTTPS (optional) ----------
resource "aws_acm_certificate" "app" {
  count             = local.has_domain ? 1 : 0
  domain_name       = var.domain
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_route53_record" "validation" {
  for_each = local.has_domain ? {
    for o in aws_acm_certificate.app[0].domain_validation_options : o.domain_name => o
  } : {}
  zone_id         = var.route53_zone_id
  name            = each.value.resource_record_name
  type            = each.value.resource_record_type
  records         = [each.value.resource_record_value]
  ttl             = 300
  allow_overwrite = true
}

resource "aws_acm_certificate_validation" "app" {
  count                   = local.has_domain ? 1 : 0
  certificate_arn         = aws_acm_certificate.app[0].arn
  validation_record_fqdns = [for r in aws_route53_record.validation : r.fqdn]
}

module "containers" {
  source                  = "../containers"
  name                    = var.name
  vpc_id                  = module.network.vpc_id
  public_subnet_ids       = module.network.public_subnet_ids
  alb_security_group_id   = module.network.alb_security_group_id
  tasks_security_group_id = module.network.tasks_security_group_id
  database                = module.database
  auth                    = module.auth
  courses_url             = module.courses.url
  domain                  = local.has_domain ? var.domain : null
  certificate_arn         = local.has_domain ? aws_acm_certificate_validation.app[0].certificate_arn : null
  backend_count           = var.backend_count
  frontend_count          = var.frontend_count
  container_insights      = var.container_insights
  deletion_protection     = var.deletion_protection
}

resource "aws_route53_record" "app" {
  count   = local.has_domain ? 1 : 0
  zone_id = var.route53_zone_id
  name    = var.domain
  type    = "A"

  alias {
    name                   = module.containers.alb_dns_name
    zone_id                = module.containers.alb_zone_id
    evaluate_target_health = true
  }
}

module "courses" {
  source                = "../courses"
  name                  = var.name
  allowed_frame_origins = concat([module.containers.app_url], var.extra_course_frame_origins)
  deletion_protection   = var.deletion_protection
}

module "ci" {
  source                   = "../ci"
  name                     = var.name
  github_repository        = var.github_repository
  branch                   = var.deploy_branch
  github_environment       = var.environment
  cluster_name             = module.containers.cluster_name
  repository_arns          = module.containers.repository_arns
  task_role_arns           = module.containers.task_role_arns
  courses_bucket_arn       = module.courses.bucket_arn
  courses_distribution_arn = module.courses.distribution_arn
}
