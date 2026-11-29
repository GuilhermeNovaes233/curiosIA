variable "nome" {
  type = string
}

variable "repositorio_github" {
  description = "dono/repositorio, ex.: guilherme/curiosia"
  type        = string
}

variable "branch" {
  description = "Branch autorizada a fazer deploy"
  type        = string
  default     = "main"
}

variable "ambiente_github" {
  description = "Nome do environment do GitHub Actions"
  type        = string
}

variable "cluster" {
  type = string
}

variable "repositorios_arn" {
  type = list(string)
}

variable "papeis_tarefa_arn" {
  type = list(string)
}

variable "bucket_cursos_arn" {
  type = string
}

variable "distribuicao_cursos_arn" {
  type = string
}
