# Backend (NestJS) and frontend (Next.js) on ECS Fargate behind a single ALB.
#   /api/*  -> backend  (port 3001)
#   rest    -> frontend (port 3000)
#
# Application deploys: Terraform creates the first task definition; GitHub
# Actions registers new revisions with the new image and updates the service.
# That is why the service ignores changes to task_definition.

data "aws_region" "current" {}
data "aws_caller_identity" "current" {}

locals {
  https = var.certificate_arn != null
  apps = {
    backend  = { port = 3001, health_path = "/api/health", cpu = var.backend_cpu, memory = var.backend_memory, count = var.backend_count }
    frontend = { port = 3000, health_path = "/", cpu = var.frontend_cpu, memory = var.frontend_memory, count = var.frontend_count }
  }
}

# ---------- images ----------
resource "aws_ecr_repository" "app" {
  for_each             = local.apps
  name                 = "${var.name}/${each.key}"
  image_tag_mutability = "IMMUTABLE"
  force_delete         = !var.deletion_protection

  image_scanning_configuration {
    scan_on_push = true
  }
}

resource "aws_ecr_lifecycle_policy" "app" {
  for_each   = aws_ecr_repository.app
  repository = each.value.name
  policy = jsonencode({
    rules = [{
      rulePriority = 1
      description  = "Keep the 20 most recent images"
      selection    = { tagStatus = "any", countType = "imageCountMoreThan", countNumber = 20 }
      action       = { type = "expire" }
    }]
  })
}

# ---------- logs ----------
resource "aws_cloudwatch_log_group" "app" {
  for_each          = local.apps
  name              = "/ecs/${var.name}/${each.key}"
  retention_in_days = var.log_retention_days
}

# ---------- cluster ----------
resource "aws_ecs_cluster" "this" {
  name = var.name

  setting {
    name  = "containerInsights"
    value = var.container_insights ? "enabled" : "disabled"
  }
}

# ---------- IAM ----------
data "aws_iam_policy_document" "ecs_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ecs-tasks.amazonaws.com"]
    }
    condition {
      test     = "StringEquals"
      variable = "aws:SourceAccount"
      values   = [data.aws_caller_identity.current.account_id]
    }
  }
}

# Used by ECS to pull images, write logs and read secrets
resource "aws_iam_role" "execution" {
  name               = "${var.name}-ecs-execution"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}

resource "aws_iam_role_policy_attachment" "execution_default" {
  role       = aws_iam_role.execution.name
  policy_arn = "arn:aws:iam::aws:policy/service-role/AmazonECSTaskExecutionRolePolicy"
}

data "aws_iam_policy_document" "execution_secrets" {
  statement {
    actions   = ["secretsmanager:GetSecretValue"]
    resources = [var.database.secret_arn]
  }
}

resource "aws_iam_role_policy" "execution_secrets" {
  name   = "secrets"
  role   = aws_iam_role.execution.id
  policy = data.aws_iam_policy_document.execution_secrets.json
}

# Identity of the running backend code
resource "aws_iam_role" "backend" {
  name               = "${var.name}-backend"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}

data "aws_iam_policy_document" "backend" {
  statement {
    sid = "ManageAccounts"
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
    resources = [var.auth.user_pool_arn]
  }
}

resource "aws_iam_role_policy" "backend" {
  name   = "backend"
  role   = aws_iam_role.backend.id
  policy = data.aws_iam_policy_document.backend.json
}

resource "aws_iam_role" "frontend" {
  name               = "${var.name}-frontend"
  assume_role_policy = data.aws_iam_policy_document.ecs_assume.json
}

# ---------- load balancer ----------
resource "aws_lb" "this" {
  name                       = var.name
  load_balancer_type         = "application"
  subnets                    = var.public_subnet_ids
  security_groups            = [var.alb_security_group_id]
  drop_invalid_header_fields = true
  idle_timeout               = 60
  enable_deletion_protection = var.deletion_protection
}

resource "aws_lb_target_group" "app" {
  for_each             = local.apps
  name                 = "${var.name}-${substr(each.key, 0, 5)}"
  port                 = each.value.port
  protocol             = "HTTP"
  target_type          = "ip"
  vpc_id               = var.vpc_id
  deregistration_delay = 30

  health_check {
    path                = each.value.health_path
    matcher             = "200-399"
    interval            = 30
    timeout             = 5
    healthy_threshold   = 2
    unhealthy_threshold = 3
  }
}

# No certificate: serve over HTTP (handy early in development)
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

# With a certificate: HTTP only redirects to HTTPS
resource "aws_lb_listener" "http_redirect" {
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
  certificate_arn   = var.certificate_arn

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

# ---------- task definitions ----------
locals {
  region  = data.aws_region.current.region
  app_url = var.domain != null ? "https://${var.domain}" : "http://${aws_lb.this.dns_name}"

  backend_environment = {
    NODE_ENV             = "production"
    PORT                 = "3001"
    AWS_REGION           = local.region
    DB_HOST              = var.database.address
    DB_PORT              = tostring(var.database.port)
    DB_NAME              = var.database.db_name
    DB_USER              = var.database.username
    DB_SSL               = "true"
    COGNITO_USER_POOL_ID = var.auth.user_pool_id
    COGNITO_CLIENT_ID    = var.auth.client_id
    COURSES_URL          = var.courses_url
    APP_URL              = local.app_url
  }

  frontend_environment = {
    NODE_ENV             = "production"
    PORT                 = "3000"
    HOSTNAME             = "0.0.0.0"
    AWS_REGION           = local.region
    COGNITO_USER_POOL_ID = var.auth.user_pool_id
    COGNITO_CLIENT_ID    = var.auth.client_id
    COURSES_URL          = var.courses_url
    APP_URL              = local.app_url
  }
}

resource "aws_ecs_task_definition" "backend" {
  family                   = "${var.name}-backend"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = local.apps.backend.cpu
  memory                   = local.apps.backend.memory
  execution_role_arn       = aws_iam_role.execution.arn
  task_role_arn            = aws_iam_role.backend.arn

  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = var.cpu_architecture
  }

  container_definitions = jsonencode([{
    name         = "backend"
    image        = "${aws_ecr_repository.app["backend"].repository_url}:${var.initial_image_tag}"
    essential    = true
    portMappings = [{ containerPort = 3001, protocol = "tcp" }]
    environment  = [for k, v in local.backend_environment : { name = k, value = v }]
    secrets = [{
      name      = "DB_PASSWORD"
      valueFrom = "${var.database.secret_arn}:password::"
    }]
    readonlyRootFilesystem = true
    mountPoints            = [{ sourceVolume = "tmp", containerPath = "/tmp" }]
    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = aws_cloudwatch_log_group.app["backend"].name
        awslogs-region        = local.region
        awslogs-stream-prefix = "backend"
      }
    }
  }])

  volume {
    name = "tmp"
  }
}

resource "aws_ecs_task_definition" "frontend" {
  family                   = "${var.name}-frontend"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = local.apps.frontend.cpu
  memory                   = local.apps.frontend.memory
  execution_role_arn       = aws_iam_role.execution.arn
  task_role_arn            = aws_iam_role.frontend.arn

  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = var.cpu_architecture
  }

  container_definitions = jsonencode([{
    name         = "frontend"
    image        = "${aws_ecr_repository.app["frontend"].repository_url}:${var.initial_image_tag}"
    essential    = true
    portMappings = [{ containerPort = 3000, protocol = "tcp" }]
    environment  = [for k, v in local.frontend_environment : { name = k, value = v }]
    logConfiguration = {
      logDriver = "awslogs"
      options = {
        awslogs-group         = aws_cloudwatch_log_group.app["frontend"].name
        awslogs-region        = local.region
        awslogs-stream-prefix = "frontend"
      }
    }
  }])
}

locals {
  task_definitions = {
    backend  = aws_ecs_task_definition.backend.arn
    frontend = aws_ecs_task_definition.frontend.arn
  }
}

# ---------- services ----------
resource "aws_ecs_service" "app" {
  for_each                          = local.apps
  name                              = each.key
  cluster                           = aws_ecs_cluster.this.id
  task_definition                   = local.task_definitions[each.key]
  desired_count                     = each.value.count
  launch_type                       = "FARGATE"
  health_check_grace_period_seconds = 60
  enable_execute_command            = false
  propagate_tags                    = "SERVICE"

  network_configuration {
    subnets          = var.public_subnet_ids
    security_groups  = [var.tasks_security_group_id]
    assign_public_ip = true
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.app[each.key].arn
    container_name   = each.key
    container_port   = each.value.port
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
