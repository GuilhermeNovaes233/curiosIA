variable "nome" {
  description = "Prefixo dos recursos, ex.: curiosia-dev"
  type        = string
}

variable "cidr" {
  description = "Faixa de IPs da VPC"
  type        = string
  default     = "10.20.0.0/16"
}
