variable "nome" {
  description = "Prefixo de todos os recursos, ex.: curiosia-dev"
  type        = string
}

variable "ambiente" {
  description = "dev ou prod (também é o nome do environment no GitHub)"
  type        = string
}

variable "cidr" {
  type = string
}

variable "dominio" {
  description = "Domínio da plataforma, ex.: app.curiosia.com.br (opcional)"
  type        = string
  default     = null
}

variable "zona_route53_id" {
  description = "Zona do Route 53 que contém o domínio (opcional)"
  type        = string
  default     = null
}

variable "repositorio_github" {
  description = "dono/repositorio"
  type        = string
}

variable "branch_deploy" {
  type    = string
  default = "main"
}

variable "banco_classe" {
  type    = string
  default = "db.t4g.micro"
}

variable "banco_multi_az" {
  type    = bool
  default = false
}

variable "banco_dias_backup" {
  type    = number
  default = 7
}

variable "quantidade_backend" {
  type    = number
  default = 1
}

variable "quantidade_frontend" {
  type    = number
  default = 1
}

variable "container_insights" {
  type    = bool
  default = false
}

variable "origens_extras_cursos" {
  description = "Outras origens que podem abrir os cursos em iframe (ex.: http://localhost:3000 em dev)"
  type        = list(string)
  default     = []
}

variable "protecao_exclusao" {
  type    = bool
  default = true
}
