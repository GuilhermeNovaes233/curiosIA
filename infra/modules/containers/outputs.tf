output "alb_dns_name" {
  value = aws_lb.this.dns_name
}

output "alb_zone_id" {
  value = aws_lb.this.zone_id
}

output "cluster_name" {
  value = aws_ecs_cluster.this.name
}

output "repository_urls" {
  value = { for k, r in aws_ecr_repository.app : k => r.repository_url }
}

output "repository_arns" {
  value = [for r in aws_ecr_repository.app : r.arn]
}

output "service_names" {
  value = { for k, s in aws_ecs_service.app : k => s.name }
}

output "task_families" {
  value = {
    backend  = aws_ecs_task_definition.backend.family
    frontend = aws_ecs_task_definition.frontend.family
  }
}

output "task_role_arns" {
  value = [aws_iam_role.execution.arn, aws_iam_role.backend.arn, aws_iam_role.frontend.arn]
}

output "app_url" {
  value = local.app_url
}
