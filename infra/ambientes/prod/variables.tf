variable "repositorio_github" {
  description = "dono/repositorio no GitHub, ex.: guilherme/curiosia"
  type        = string
}

variable "dominio" {
  description = "Domínio público deste ambiente (opcional)"
  type        = string
  default     = null
}

variable "zona_route53_id" {
  description = "ID da zona do Route 53 do domínio (opcional)"
  type        = string
  default     = null
}
