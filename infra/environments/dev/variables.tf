variable "github_repository" {
  description = "GitHub owner/repository, e.g. GuilhermeNovaes233/curiosIA"
  type        = string
}

variable "domain" {
  description = "Public domain for this environment (optional)"
  type        = string
  default     = null
}

variable "route53_zone_id" {
  description = "Route 53 hosted zone ID for the domain (optional)"
  type        = string
  default     = null
}

variable "admin_users" {
  description = "Platform administrators: Cognito username => email and name. Each gets an invitation email."
  type = map(object({
    email = string
    name  = string
  }))
  default = {}
}
