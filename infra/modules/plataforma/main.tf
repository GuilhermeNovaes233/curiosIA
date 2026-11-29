# Junta todos os módulos de um ambiente da CuriosIA.

locals {
  com_dominio = var.dominio != null && var.zona_route53_id != null
}

module "rede" {
  source = "../rede"
  nome   = var.nome
  cidr   = var.cidr
}

module "banco" {
  source            = "../banco"
  nome              = var.nome
  subnets           = module.rede.subnets_privadas
  security_group    = module.rede.sg_banco
  classe            = var.banco_classe
  multi_az          = var.banco_multi_az
  dias_backup       = var.banco_dias_backup
  protecao_exclusao = var.protecao_exclusao
}

module "login" {
  source            = "../login"
  nome              = var.nome
  protecao_exclusao = var.protecao_exclusao
}

# ---------- domínio e HTTPS (opcional) ----------
resource "aws_acm_certificate" "app" {
  count             = local.com_dominio ? 1 : 0
  domain_name       = var.dominio
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_route53_record" "validacao" {
  for_each = local.com_dominio ? {
    for o in aws_acm_certificate.app[0].domain_validation_options : o.domain_name => o
  } : {}
  zone_id         = var.zona_route53_id
  name            = each.value.resource_record_name
  type            = each.value.resource_record_type
  records         = [each.value.resource_record_value]
  ttl             = 300
  allow_overwrite = true
}

resource "aws_acm_certificate_validation" "app" {
  count                   = local.com_dominio ? 1 : 0
  certificate_arn         = aws_acm_certificate.app[0].arn
  validation_record_fqdns = [for r in aws_route53_record.validacao : r.fqdn]
}

module "containers" {
  source              = "../containers"
  nome                = var.nome
  vpc_id              = module.rede.vpc_id
  subnets_publicas    = module.rede.subnets_publicas
  sg_alb              = module.rede.sg_alb
  sg_tarefas          = module.rede.sg_tarefas
  banco               = module.banco
  login               = module.login
  cursos_url          = module.cursos.url
  dominio             = local.com_dominio ? var.dominio : null
  certificado_arn     = local.com_dominio ? aws_acm_certificate_validation.app[0].certificate_arn : null
  quantidade_backend  = var.quantidade_backend
  quantidade_frontend = var.quantidade_frontend
  container_insights  = var.container_insights
  protecao_exclusao   = var.protecao_exclusao
}

resource "aws_route53_record" "app" {
  count   = local.com_dominio ? 1 : 0
  zone_id = var.zona_route53_id
  name    = var.dominio
  type    = "A"

  alias {
    name                   = module.containers.alb_dns
    zone_id                = module.containers.alb_zone_id
    evaluate_target_health = true
  }
}

module "cursos" {
  source             = "../cursos"
  nome               = var.nome
  origens_permitidas = concat([module.containers.app_url], var.origens_extras_cursos)
  protecao_exclusao  = var.protecao_exclusao
}

module "ci" {
  source                  = "../ci"
  nome                    = var.nome
  repositorio_github      = var.repositorio_github
  branch                  = var.branch_deploy
  ambiente_github         = var.ambiente
  cluster                 = module.containers.cluster
  repositorios_arn        = module.containers.repositorios_arn
  papeis_tarefa_arn       = module.containers.papeis_tarefa_arn
  bucket_cursos_arn       = module.cursos.bucket_arn
  distribuicao_cursos_arn = module.cursos.distribuicao_arn
}
