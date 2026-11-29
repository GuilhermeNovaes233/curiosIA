output "bucket" {
  value = aws_s3_bucket.cursos.bucket
}

output "bucket_arn" {
  value = aws_s3_bucket.cursos.arn
}

output "url" {
  value = "https://${aws_cloudfront_distribution.cursos.domain_name}"
}

output "distribuicao_id" {
  value = aws_cloudfront_distribution.cursos.id
}

output "distribuicao_arn" {
  value = aws_cloudfront_distribution.cursos.arn
}
