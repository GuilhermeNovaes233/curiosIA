# Backend (NestJS) e frontend (Next.js) em ECS Fargate atrás de um único ALB.
#   /api/*  -> backend  (porta 3001)
#   resto   -> frontend (porta 3000)
#
# Deploy das aplicações: o Terraform cria a primeira definição de tarefa; o
# GitHub Actions registra novas revisões com a imagem nova e atualiza o serviço.
# Por isso o serviço ignora mudanças em task_definition.

data "aws_region" "atual" {}
data "aws_caller_identity" "atual" {}

locals {
  https = var.certificado_arn != null
  apps  = {
    backend  = { porta = 3001, saude = "/api/health", cpu = var.cpu_backend, memoria = var.memoria_backend, quantidade = var.quantidade_backend }
    frontend = { porta = 3000, saude = "/", cpu = var.cpu_frontend, memoria = var.memoria_frontend, quantidade = var.quantidade_frontend }
  }
}

# ---------- imagens ----------
resource "aws_ecr_repository" "app" {
  for_each             = local.apps
  name                 = "${var.nome}/${each.key}"
  image_tag_mutability = "IMMUTABLE"
  force_delete         = !var.protecao_exclusao

  image_scanning_configuration {
    scan_on_push = true
  }
}

resource "aws_ecr_lifecycle_policy" "app" {
  for_each   = aws_ecr_repository.app
  repository = each.value.name
  policy     = jsonencode({
    rules = [{
      rulePriority = 1
      description  = "Manter as 20 imagens mais recentes"
      selection    = { tagStatus = "any", countType = "imageCountMoreThan", countNumber = 20 }
      action       = { type = "expire" }
    }]
  })
}

# ---------- logs ----------
resource "aws_cloudwatch_log_group" "app" {
  for_each          = local.apps
  name              = "/ecs/${var.nome}/${each.key}"
  retention_in_days = var.dias_logs
}

# ---------- cluster ----------
resource "aws_ecs_cluster" "this" {
  name = var.nome

  setting {
    name  = "containerInsights"
    value = var.container_insights ? "enabled" : "disabled"
  }
}

# ---------- permissões ----------
data "aws_iam_policy_document" "assume_ecs" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "aws:SourceAccount"
      values   = [data.aws_caller_identity.atual.account_id]
    }
  }
}

# usado pelo ECS para baixar a imagem, escrever logs e ler segredos
resource "aws_iam_role" "execucao" {
  name               = "${var.nome}-ecs-execucao"
  assume_role_policy = data.aws_iam_policy_document.assume_ecs.json
}

resource "aws_iam_role_policy_attachment" "execucao_padrao" {
  role       = aws_iam_role.execucao.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

data "aws_iam_policy_document" "execucao_segredos" {
  statement {
    actions   = ["secretsmanager:GetSecretValue"]
    resources = [var.banco.segredo_arn]
  }
}

resource "aws_iam_role_policy" "execucao_segredos" {
  name   = "segredos"
  role   = aws_iam_role.execucao.id
  policy = data.aws_iam_policy_document.execucao_segredos.json
}

# identidade do código do backend em execução
resource "aws_iam_role" "backend" {
  name               = "${var.nome}-backend"
  assume_role_policy = data.aws_iam_policy_document.assume_ecs.json
}

data "aws_iam_policy_document" "backend" {
  statement {
    sid     = "GerenciarContas"
    actions = [
      "cognito-idp:AdminCreateUser",
      "cognito-idp:AdminSetUserPassword",
      "cognito-idp:AdminAddUserToGroup",
      "cognito-idp:AdminRemoveUserFromGroup",
      "cognito-idp:AdminDisableUser",
      "cognito-idp:AdminEnableUser",
      "cognito-idp:AdminDeleteUser",
      "cognito-idp:AdminGetUser",
      "cognito-idp:AdminListGroupsForUser",
    ]
    resources = [var.login.user_pool_arn]
  }
}

resource "aws_iam_role_policy" "backend" {
  name   = "backend"
  role   = aws_iam_role.backend.id
  policy = data.aws_iam_policy_document.backend.json
}

resource "aws_iam_role" "frontend" {
  name               = "${var.nome}-frontend"
  assume_role_policy = data.aws_iam_policy_document.assume_ecs.json
}

# ---------- load balancer ----------
resource "aws_lb" "this" {
  name                       = var.nome
  load_balancer_type         = "application"
  subnets                    = var.subnets_publicas
  security_groups            = [var.sg_alb]
  drop_invalid_header_fields = true
  idle_timeout               = 60
  enable_deletion_protection = var.protecao_exclusao
}

resource "aws_lb_target_group" "app" {
  for_each             = local.apps
  name                 = "${var.nome}-${substr(each.key, 0, 5)}"
  port                 = each.value.porta
  protocol             = "HTTP"
  target_type          = "ip"
  vpc_id               = var.vpc_id
  deregistration_delay = 30

  health_check {
    path                = each.value.saude
    matcher             = "200-399"
    interval            = 30
    timeout             = 5
    healthy_threshold   = 2
    unhealthy_threshold = 3
  }
}

# sem certificado: atende em HTTP (útil no começo do desenvolvimento)
resource "aws_lb_listener" "http" {
  count             = local.https ? 0 : 1
  load_balancer_arn = aws_lb.this.arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.app["frontend"].arn
  }
}

# com certificado: HTTP só redireciona para HTTPS
resource "aws_lb_listener" "http_redireciona" {
  count             = local.https ? 1 : 0
  load_balancer_arn = aws_lb.this.arn
  port              = 80
  protocol          = "HTTP"

  default_action {
    type = "redirect"
    redirect {
      port        = "443"
      protocol    = "HTTPS"
      status_code = "HTTP_301"
    }
  }
}

resource "aws_lb_listener" "https" {
  count             = local.https ? 1 : 0
  load_balancer_arn = aws_lb.this.arn
  port              = 443
  protocol          = "HTTPS"
  ssl_policy        = "ELBSecurityPolicy-TLS13-1-2-2021-06"
  certificate_arn   = var.certificado_arn

  default_action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.app["frontend"].arn
  }
}

resource "aws_lb_listener_rule" "api" {
  listener_arn = local.https ? aws_lb_listener.https[0].arn : aws_lb_listener.http[0].arn
  priority     = 10

  action {
    type             = "forward"
    target_group_arn = aws_lb_target_group.app["backend"].arn
  }

  condition {
    path_pattern {
      values = ["/api", "/api/*"]
    }
  }
}

# ---------- definições de tarefa ----------
locals {
  regiao  = data.aws_region.atual.region
  app_url = var.dominio != null ? "https://${var.dominio}" : "http://${aws_lb.this.dns_name}"

  ambiente_backend = {
    NODE_ENV             = "production"
    PORT                 = "3001"
    AWS_REGION           = local.regiao
    DB_HOST              = var.banco.endereco
    DB_PORT              = tostring(var.banco.porta)
    DB_NAME              = var.banco.nome_banco
    DB_USER              = var.banco.usuario
    DB_SSL               = "true"
    COGNITO_USER_POOL_ID = var.login.user_pool_id
    COGNITO_CLIENT_ID    = var.login.client_id
    CURSOS_URL           = var.cursos_url
    APP_URL              = local.app_url
  }

  ambiente_frontend = {
    NODE_ENV             = "production"
    PORT                 = "3000"
    HOSTNAME             = "0.0.0.0"
    AWS_REGION           = local.regiao
    COGNITO_USER_POOL_ID = var.login.user_pool_id
    COGNITO_CLIENT_ID    = var.login.client_id
    CURSOS_URL           = var.cursos_url
    APP_URL              = local.app_url
  }
}

resource "aws_ecs_task_definition" "backend" {
  family                   = "${var.nome}-backend"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = local.apps.backend.cpu
  memory                   = local.apps.backend.memoria
  execution_role_arn       = aws_iam_role.execucao.arn
  task_role_arn            = aws_iam_role.backend.arn

  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = var.arquitetura
  }

  container_definitions = jsonencode([{
    name         = "backend"
    image        = "${aws_ecr_repository.app["backend"].repository_url}:${var.tag_inicial}"
    essential    = true
    portMappings = [{ containerPort = 3001, protocol = "tcp" }]
    environment  = [for k, v in local.ambiente_backend : { name = k, value = v }]
    secrets      = [{
      name      = "DB_PASSWORD"
      valueFrom = "${var.banco.segredo_arn}:password::"
    }]
    readonlyRootFilesystem = true
    mountPoints            = [{ sourceVolume = "tmp", containerPath = "/tmp" }]
    logConfiguration       = {
      logDriver = "awslogs"
      options   = {
        awslogs-group         = aws_cloudwatch_log_group.app["backend"].name
        awslogs-region        = local.regiao
        awslogs-stream-prefix = "backend"
      }
    }
  }])

  volume {
    name = "tmp"
  }
}

resource "aws_ecs_task_definition" "frontend" {
  family                   = "${var.nome}-frontend"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = local.apps.frontend.cpu
  memory                   = local.apps.frontend.memoria
  execution_role_arn       = aws_iam_role.execucao.arn
  task_role_arn            = aws_iam_role.frontend.arn

  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = var.arquitetura
  }

  container_definitions = jsonencode([{
    name             = "frontend"
    image            = "${aws_ecr_repository.app["frontend"].repository_url}:${var.tag_inicial}"
    essential        = true
    portMappings     = [{ containerPort = 3000, protocol = "tcp" }]
    environment      = [for k, v in local.ambiente_frontend : { name = k, value = v }]
    logConfiguration = {
      logDriver = "awslogs"
      options   = {
        awslogs-group         = aws_cloudwatch_log_group.app["frontend"].name
        awslogs-region        = local.regiao
        awslogs-stream-prefix = "frontend"
      }
    }
  }])
}

locals {
  definicoes = {
    backend  = aws_ecs_task_definition.backend.arn
    frontend = aws_ecs_task_definition.frontend.arn
  }
}

# ---------- serviços ----------
resource "aws_ecs_service" "app" {
  for_each                          = local.apps
  name                              = each.key
  cluster                           = aws_ecs_cluster.this.id
  task_definition                   = local.definicoes[each.key]
  desired_count                     = each.value.quantidade
  launch_type                       = "FARGATE"
  health_check_grace_period_seconds = 60
  enable_execute_command            = false
  propagate_tags                    = "SERVICE"

  network_configuration {
    subnets          = var.subnets_publicas
    security_groups  = [var.sg_tarefas]
    assign_public_ip = true
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.app[each.key].arn
    container_name   = each.key
    container_port   = each.value.porta
  }

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  lifecycle {
    ignore_changes = [task_definition]
  }

  depends_on = [aws_lb_listener.http, aws_lb_listener.https]
}
