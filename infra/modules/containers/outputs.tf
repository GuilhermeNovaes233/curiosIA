output "alb_dns" {
  value = aws_lb.this.dns_name
}

output "alb_zone_id" {
  value = aws_lb.this.zone_id
}

output "cluster" {
  value = aws_ecs_cluster.this.name
}

output "repositorios" {
  value = { for k, r in aws_ecr_repository.app : k => r.repository_url }
}

output "repositorios_arn" {
  value = [for r in aws_ecr_repository.app : r.arn]
}

output "servicos" {
  value = { for k, s in aws_ecs_service.app : k => s.name }
}

output "familias_tarefa" {
  value = {
    backend  = aws_ecs_task_definition.backend.family
    frontend = aws_ecs_task_definition.frontend.family
  }
}

output "papeis_tarefa_arn" {
  value = [aws_iam_role.execucao.arn, aws_iam_role.backend.arn, aws_iam_role.frontend.arn]
}

output "app_url" {
  value = local.app_url
}
