variable "nome" {
  type = string
}

variable "vpc_id" {
  type = string
}

variable "subnets_publicas" {
  type = list(string)
}

variable "sg_alb" {
  type = string
}

variable "sg_tarefas" {
  type = string
}

variable "banco" {
  description = "Saídas do módulo banco"
  type        = object({
    endereco    = string
    porta       = number
    nome_banco  = string
    usuario     = string
    segredo_arn = string
  })
}

variable "login" {
  description = "Saídas do módulo login"
  type        = object({
    user_pool_id  = string
    user_pool_arn = string
    client_id     = string
  })
}

variable "cursos_url" {
  type = string
}

variable "dominio" {
  description = "Domínio público da plataforma (ex.: app.curiosia.com.br); null usa o endereço do ALB"
  type        = string
  default     = null
}

variable "certificado_arn" {
  description = "Certificado ACM para HTTPS; null atende só em HTTP"
  type        = string
  default     = null
}

variable "tag_inicial" {
  description = "Tag da imagem usada na primeira definição de tarefa"
  type        = string
  default     = "inicial"
}

variable "arquitetura" {
  description = "X86_64 ou ARM64 (ARM é mais barato, mas exige imagens arm64)"
  type        = string
  default     = "X86_64"
}

variable "cpu_backend" {
  type    = number
  default = 256
}

variable "memoria_backend" {
  type    = number
  default = 512
}

variable "quantidade_backend" {
  type    = number
  default = 1
}

variable "cpu_frontend" {
  type    = number
  default = 256
}

variable "memoria_frontend" {
  type    = number
  default = 512
}

variable "quantidade_frontend" {
  type    = number
  default = 1
}

variable "dias_logs" {
  type    = number
  default = 30
}

variable "container_insights" {
  description = "Métricas detalhadas do ECS (têm custo adicional)"
  type        = bool
  default     = false
}

variable "protecao_exclusao" {
  type    = bool
  default = true
}
