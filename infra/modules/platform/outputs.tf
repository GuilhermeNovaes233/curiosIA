output "app_url" {
  value = module.containers.app_url
}

output "courses_url" {
  value = module.courses.url
}

output "courses_bucket" {
  value = module.courses.bucket
}

output "courses_distribution_id" {
  value = module.courses.distribution_id
}

output "repository_urls" {
  value = module.containers.repository_urls
}

output "cluster_name" {
  value = module.containers.cluster_name
}

output "service_names" {
  value = module.containers.service_names
}

output "task_families" {
  value = module.containers.task_families
}

output "cognito_user_pool_id" {
  value = module.auth.user_pool_id
}

output "cognito_client_id" {
  value = module.auth.client_id
}

output "deploy_role_arn" {
  value = module.ci.deploy_role_arn
}

output "database_address" {
  value = module.database.address
}
