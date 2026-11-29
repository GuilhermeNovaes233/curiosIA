variable "name" {
  type = string
}

variable "github_repository" {
  description = "owner/repository, e.g. GuilhermeNovaes233/curiosIA"
  type        = string
}

variable "branch" {
  description = "Branch allowed to deploy"
  type        = string
  default     = "main"
}

variable "github_environment" {
  description = "GitHub Actions environment name"
  type        = string
}

variable "cluster_name" {
  type = string
}

variable "repository_arns" {
  type = list(string)
}

variable "task_role_arns" {
  type = list(string)
}

variable "courses_bucket_arn" {
  type = string
}

variable "courses_distribution_arn" {
  type = string
}
