output "bucket" {
  value = aws_s3_bucket.courses.bucket
}

output "bucket_arn" {
  value = aws_s3_bucket.courses.arn
}

output "url" {
  value = "https://${aws_cloudfront_distribution.courses.domain_name}"
}

output "distribution_id" {
  value = aws_cloudfront_distribution.courses.id
}

output "distribution_arn" {
  value = aws_cloudfront_distribution.courses.arn
}
