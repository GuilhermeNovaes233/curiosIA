variable "name" {
  description = "Resource name prefix, e.g. curiosia-dev"
  type        = string
}

variable "cidr" {
  description = "VPC IP range"
  type        = string
  default     = "10.20.0.0/16"
}
