# VPC em duas zonas de disponibilidade de São Paulo.
#
# Decisão de custo: não há NAT Gateway. As tarefas do ECS ficam nas sub-redes
# públicas com IP público, mas o security group só aceita tráfego vindo do
# load balancer. O banco fica nas sub-redes privadas, sem rota para a internet.

data "aws_availability_zones" "disponiveis" {
  state = "available"
}

locals {
  azs = slice(data.aws_availability_zones.disponiveis.names, 0, 2)
}

resource "aws_vpc" "this" {
  cidr_block           = var.cidr
  enable_dns_support   = true
  enable_dns_hostnames = true
  tags                 = { Name = var.nome }
}

# o security group padrão da VPC fica sem nenhuma regra (nada usa ele)
resource "aws_default_security_group" "padrao" {
  vpc_id = aws_vpc.this.id
  tags   = { Name = "${var.nome}-padrao-bloqueado" }
}

resource "aws_internet_gateway" "this" {
  vpc_id = aws_vpc.this.id
  tags   = { Name = var.nome }
}

resource "aws_subnet" "publica" {
  count             = 2
  vpc_id            = aws_vpc.this.id
  cidr_block        = cidrsubnet(var.cidr, 8, count.index)
  availability_zone = local.azs[count.index]
  tags              = { Name = "${var.nome}-publica-${count.index + 1}" }
}

resource "aws_subnet" "privada" {
  count             = 2
  vpc_id            = aws_vpc.this.id
  cidr_block        = cidrsubnet(var.cidr, 8, count.index + 10)
  availability_zone = local.azs[count.index]
  tags              = { Name = "${var.nome}-privada-${count.index + 1}" }
}

resource "aws_route_table" "publica" {
  vpc_id = aws_vpc.this.id
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.this.id
  }
  tags = { Name = "${var.nome}-publica" }
}

resource "aws_route_table_association" "publica" {
  count          = 2
  subnet_id      = aws_subnet.publica[count.index].id
  route_table_id = aws_route_table.publica.id
}

# sem rota para a internet: só tráfego interno da VPC
resource "aws_route_table" "privada" {
  vpc_id = aws_vpc.this.id
  tags   = { Name = "${var.nome}-privada" }
}

resource "aws_route_table_association" "privada" {
  count          = 2
  subnet_id      = aws_subnet.privada[count.index].id
  route_table_id = aws_route_table.privada.id
}

# ---------- security groups ----------
resource "aws_security_group" "alb" {
  name        = "${var.nome}-alb"
  description = "Load balancer publico"
  vpc_id      = aws_vpc.this.id
  tags        = { Name = "${var.nome}-alb" }
}

resource "aws_vpc_security_group_ingress_rule" "alb_http" {
  security_group_id = aws_security_group.alb.id
  description       = "HTTP (redireciona para HTTPS quando houver certificado)"
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "tcp"
  from_port         = 80
  to_port           = 80
}

resource "aws_vpc_security_group_ingress_rule" "alb_https" {
  security_group_id = aws_security_group.alb.id
  description       = "HTTPS"
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "tcp"
  from_port         = 443
  to_port           = 443
}

resource "aws_vpc_security_group_egress_rule" "alb_para_tarefas" {
  security_group_id            = aws_security_group.alb.id
  description                  = "Encaminha para as tarefas do ECS"
  referenced_security_group_id = aws_security_group.tarefas.id
  ip_protocol                  = "tcp"
  from_port                    = 3000
  to_port                      = 3001
}

resource "aws_security_group" "tarefas" {
  name        = "${var.nome}-tarefas"
  description = "Tarefas do ECS (backend e frontend)"
  vpc_id      = aws_vpc.this.id
  tags        = { Name = "${var.nome}-tarefas" }
}

resource "aws_vpc_security_group_ingress_rule" "tarefas_do_alb" {
  security_group_id            = aws_security_group.tarefas.id
  description                  = "Somente o load balancer"
  referenced_security_group_id = aws_security_group.alb.id
  ip_protocol                  = "tcp"
  from_port                    = 3000
  to_port                      = 3001
}

resource "aws_vpc_security_group_egress_rule" "tarefas_https" {
  security_group_id = aws_security_group.tarefas.id
  description       = "HTTPS de saida (ECR, Cognito, Secrets Manager, CloudWatch)"
  cidr_ipv4         = "0.0.0.0/0"
  ip_protocol       = "tcp"
  from_port         = 443
  to_port           = 443
}

resource "aws_vpc_security_group_egress_rule" "tarefas_banco" {
  security_group_id            = aws_security_group.tarefas.id
  description                  = "PostgreSQL"
  referenced_security_group_id = aws_security_group.banco.id
  ip_protocol                  = "tcp"
  from_port                    = 5432
  to_port                      = 5432
}

resource "aws_security_group" "banco" {
  name        = "${var.nome}-banco"
  description = "RDS PostgreSQL, acessivel apenas pelas tarefas"
  vpc_id      = aws_vpc.this.id
  tags        = { Name = "${var.nome}-banco" }
}

resource "aws_vpc_security_group_ingress_rule" "banco_das_tarefas" {
  security_group_id            = aws_security_group.banco.id
  description                  = "PostgreSQL vindo das tarefas"
  referenced_security_group_id = aws_security_group.tarefas.id
  ip_protocol                  = "tcp"
  from_port                    = 5432
  to_port                      = 5432
}
