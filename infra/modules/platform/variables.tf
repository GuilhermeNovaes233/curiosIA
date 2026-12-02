variable "name" {
  description = "Prefix for every resource, e.g. curiosia-dev"
  type        = string
}

variable "environment" {
  description = "dev or prod (also the GitHub environment name)"
  type        = string
}

variable "cidr" {
  type = string
}

variable "domain" {
  description = "Platform domain, e.g. app.curiosia.com.br (optional)"
  type        = string
  default     = null
}

variable "route53_zone_id" {
  description = "Route 53 hosted zone that contains the domain (optional)"
  type        = string
  default     = null
}

variable "github_repository" {
  description = "owner/repository"
  type        = string
}

variable "deploy_branch" {
  type    = string
  default = "main"
}

variable "db_instance_class" {
  type    = string
  default = "db.t4g.micro"
}

variable "db_multi_az" {
  type    = bool
  default = false
}

variable "db_backup_retention_days" {
  type    = number
  default = 7
}

variable "backend_count" {
  type    = number
  default = 1
}

variable "frontend_count" {
  type    = number
  default = 1
}

variable "container_insights" {
  type    = bool
  default = false
}

variable "extra_course_frame_origins" {
  description = "Other origins allowed to embed courses in an iframe (e.g. http://localhost:3000 in dev)"
  type        = list(string)
  default     = []
}

variable "deletion_protection" {
  type    = bool
  default = true
}

variable "admin_users" {
  description = "Platform administrators created in Cognito (username => email and name); see modules/auth"
  type = map(object({
    email = string
    name  = string
  }))
  default = {}
}
