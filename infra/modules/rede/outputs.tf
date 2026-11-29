output "vpc_id" {
  value = aws_vpc.this.id
}

output "subnets_publicas" {
  value = aws_subnet.publica[*].id
}

output "subnets_privadas" {
  value = aws_subnet.privada[*].id
}

output "sg_alb" {
  value = aws_security_group.alb.id
}

output "sg_tarefas" {
  value = aws_security_group.tarefas.id
}

output "sg_banco" {
  value = aws_security_group.banco.id
}
