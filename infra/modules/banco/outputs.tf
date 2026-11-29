output "endereco" {
  value = aws_db_instance.this.address
}

output "porta" {
  value = aws_db_instance.this.port
}

output "nome_banco" {
  value = aws_db_instance.this.db_name
}

output "usuario" {
  value = aws_db_instance.this.username
}

output "segredo_arn" {
  description = "Segredo do Secrets Manager com a senha (chave password)"
  value       = aws_db_instance.this.master_user_secret[0].secret_arn
}
