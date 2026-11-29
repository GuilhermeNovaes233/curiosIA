output "app_url" {
  value = module.containers.app_url
}

output "cursos_url" {
  value = module.cursos.url
}

output "bucket_cursos" {
  value = module.cursos.bucket
}

output "distribuicao_cursos_id" {
  value = module.cursos.distribuicao_id
}

output "repositorios" {
  value = module.containers.repositorios
}

output "cluster" {
  value = module.containers.cluster
}

output "servicos" {
  value = module.containers.servicos
}

output "familias_tarefa" {
  value = module.containers.familias_tarefa
}

output "cognito_user_pool_id" {
  value = module.login.user_pool_id
}

output "cognito_client_id" {
  value = module.login.client_id
}

output "papel_deploy_arn" {
  value = module.ci.papel_deploy_arn
}

output "banco_endereco" {
  value = module.banco.endereco
}
