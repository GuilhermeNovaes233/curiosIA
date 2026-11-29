# RDS PostgreSQL nas sub-redes privadas.
# A senha do usuário principal é gerada e guardada pelo próprio RDS no
# Secrets Manager (manage_master_user_password): ninguém precisa conhecê-la.

resource "aws_db_subnet_group" "this" {
  name       = var.nome
  subnet_ids = var.subnets
}

resource "aws_db_parameter_group" "this" {
  name   = var.nome
  family = "postgres${var.versao_postgres}"

  parameter {
    name  = "rds.force_ssl"
    value = "1"
  }

  parameter {
    name  = "log_min_duration_statement"
    value = "1000"
  }
}

resource "aws_db_instance" "this" {
  identifier     = var.nome
  engine         = "postgres"
  engine_version = var.versao_postgres
  instance_class = var.classe

  db_name                     = "curiosia"
  username                    = "curiosia_admin"
  manage_master_user_password = true

  allocated_storage     = 20
  max_allocated_storage = 100
  storage_type          = "gp3"
  storage_encrypted     = true

  db_subnet_group_name   = aws_db_subnet_group.this.name
  vpc_security_group_ids = [var.security_group]
  parameter_group_name   = aws_db_parameter_group.this.name
  publicly_accessible    = false
  multi_az               = var.multi_az

  backup_retention_period    = var.dias_backup
  copy_tags_to_snapshot      = true
  auto_minor_version_upgrade = true
  deletion_protection        = var.protecao_exclusao
  skip_final_snapshot        = !var.protecao_exclusao
  final_snapshot_identifier  = var.protecao_exclusao ? "${var.nome}-final" : null

  enabled_cloudwatch_logs_exports = ["postgresql"]
}
