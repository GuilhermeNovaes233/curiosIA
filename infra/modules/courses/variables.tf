variable "name" {
  type = string
}

variable "allowed_frame_origins" {
  description = "Origins allowed to embed courses in an iframe, e.g. [\"https://app.curiosia.com.br\"]"
  type        = list(string)
}

variable "deletion_protection" {
  type    = bool
  default = true
}
