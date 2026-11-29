variable "name" {
  type = string
}

variable "subnet_ids" {
  description = "Private subnets"
  type        = list(string)
}

variable "security_group_id" {
  type = string
}

variable "postgres_version" {
  description = "PostgreSQL major version"
  type        = string
  default     = "17"
}

variable "instance_class" {
  description = "Instance size"
  type        = string
  default     = "db.t4g.micro"
}

variable "multi_az" {
  description = "Standby replica in another zone (doubles the database cost)"
  type        = bool
  default     = false
}

variable "backup_retention_days" {
  type    = number
  default = 7
}

variable "deletion_protection" {
  description = "Prevents accidental deletion and keeps a final snapshot"
  type        = bool
  default     = true
}
