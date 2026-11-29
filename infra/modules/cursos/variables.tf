variable "nome" {
  type = string
}

variable "origens_permitidas" {
  description = "Origens que podem abrir os cursos em iframe, ex.: [\"https://app.curiosia.com.br\"]"
  type        = list(string)
}

variable "protecao_exclusao" {
  type    = bool
  default = true
}
