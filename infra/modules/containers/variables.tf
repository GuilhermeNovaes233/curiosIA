variable "name" {
  type = string
}

variable "vpc_id" {
  type = string
}

variable "public_subnet_ids" {
  type = list(string)
}

variable "alb_security_group_id" {
  type = string
}

variable "tasks_security_group_id" {
  type = string
}

variable "database" {
  description = "Outputs of the database module"
  type = object({
    address    = string
    port       = number
    db_name    = string
    username   = string
    secret_arn = string
  })
}

variable "auth" {
  description = "Outputs of the auth module"
  type = object({
    user_pool_id  = string
    user_pool_arn = string
    client_id     = string
  })
}

variable "courses_url" {
  type = string
}

variable "domain" {
  description = "Public domain of the platform (e.g. app.curiosia.com.br); null uses the ALB address"
  type        = string
  default     = null
}

variable "certificate_arn" {
  description = "ACM certificate for HTTPS; null serves HTTP only"
  type        = string
  default     = null
}

variable "initial_image_tag" {
  description = "Image tag used by the first task definition"
  type        = string
  default     = "initial"
}

variable "cpu_architecture" {
  description = "X86_64 or ARM64 (ARM is cheaper but needs arm64 images)"
  type        = string
  default     = "X86_64"
}

variable "backend_cpu" {
  type    = number
  default = 256
}

variable "backend_memory" {
  type    = number
  default = 512
}

variable "backend_count" {
  type    = number
  default = 1
}

variable "frontend_cpu" {
  type    = number
  default = 256
}

variable "frontend_memory" {
  type    = number
  default = 512
}

variable "frontend_count" {
  type    = number
  default = 1
}

variable "log_retention_days" {
  type    = number
  default = 30
}

variable "container_insights" {
  description = "Detailed ECS metrics (extra cost)"
  type        = bool
  default     = false
}

variable "deletion_protection" {
  type    = bool
  default = true
}
