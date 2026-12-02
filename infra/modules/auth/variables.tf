variable "name" {
  type = string
}

variable "deletion_protection" {
  type    = bool
  default = true
}

variable "admin_users" {
  description = <<-EOT
    Platform administrators created by Terraform (the first admin cannot be invited by anyone else).
    Key: Cognito username (lowercase letters, numbers and dots; not an email). Cognito emails each
    one a temporary password; the API links the account on the first sign-in.
  EOT
  type = map(object({
    email = string
    name  = string
  }))
  default = {}

  validation {
    condition     = alltrue([for username in keys(var.admin_users) : can(regex("^[a-z0-9][a-z0-9.]{2,19}$", username))])
    error_message = "admin_users keys must be 3 to 20 lowercase letters, numbers or dots (e.g. guilherme)."
  }

  validation {
    condition     = alltrue([for u in values(var.admin_users) : can(regex("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", u.email))])
    error_message = "Each admin needs a valid email."
  }
}
