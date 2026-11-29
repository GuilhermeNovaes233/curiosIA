variable "nome" {
  type = string
}

variable "subnets" {
  description = "Sub-redes privadas"
  type        = list(string)
}

variable "security_group" {
  type = string
}

variable "versao_postgres" {
  description = "Versão principal do PostgreSQL"
  type        = string
  default     = "17"
}

variable "classe" {
  description = "Tamanho da instância"
  type        = string
  default     = "db.t4g.micro"
}

variable "multi_az" {
  description = "Réplica em outra zona (dobra o custo do banco)"
  type        = bool
  default     = false
}

variable "dias_backup" {
  type    = number
  default = 7
}

variable "protecao_exclusao" {
  description = "Impede apagar o banco por engano e guarda um snapshot final"
  type        = bool
  default     = true
}
