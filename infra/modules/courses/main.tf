# Static course packages (HTML, JS, images), versioned by folder:
#   s3://<bucket>/forest-guardians/1.0.0/index.html
# The bucket is private; only CloudFront reads it (Origin Access Control).

resource "aws_s3_bucket" "courses" {
  bucket_prefix = "${var.name}-courses-"
  force_destroy = !var.deletion_protection
}

resource "aws_s3_bucket_public_access_block" "courses" {
  bucket                  = aws_s3_bucket.courses.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "courses" {
  bucket = aws_s3_bucket.courses.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "courses" {
  bucket = aws_s3_bucket.courses.id
  rule {
    id     = "cleanup"
    status = "Enabled"
    filter {}
    noncurrent_version_expiration {
      noncurrent_days = 30
    }
    abort_incomplete_multipart_upload {
      days_after_initiation = 7
    }
  }
}

resource "aws_s3_bucket_server_side_encryption_configuration" "courses" {
  bucket = aws_s3_bucket.courses.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_cloudfront_origin_access_control" "courses" {
  name                              = "${var.name}-courses"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

data "aws_cloudfront_cache_policy" "optimized" {
  name = "Managed-CachingOptimized"
}

resource "aws_cloudfront_response_headers_policy" "courses" {
  name = "${var.name}-courses"

  security_headers_config {
    content_type_options {
      override = true
    }
    strict_transport_security {
      access_control_max_age_sec = 31536000
      include_subdomains         = true
      preload                    = true
      override                   = true
    }
    referrer_policy {
      referrer_policy = "strict-origin-when-cross-origin"
      override        = true
    }
    # Courses can only be embedded in an iframe by the platform's own origins
    content_security_policy {
      content_security_policy = "frame-ancestors ${join(" ", var.allowed_frame_origins)}"
      override                = true
    }
  }
}

resource "aws_cloudfront_distribution" "courses" {
  enabled             = true
  comment             = "${var.name} courses"
  is_ipv6_enabled     = true
  http_version        = "http2and3"
  default_root_object = "index.html"
  # PriceClass_All is the only class that includes South American edge locations
  price_class = "PriceClass_All"

  origin {
    domain_name              = aws_s3_bucket.courses.bucket_regional_domain_name
    origin_id                = "s3-courses"
    origin_access_control_id = aws_cloudfront_origin_access_control.courses.id
  }

  default_cache_behavior {
    target_origin_id           = "s3-courses"
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD", "OPTIONS"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = data.aws_cloudfront_cache_policy.optimized.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.courses.id
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
  }
}

data "aws_iam_policy_document" "courses" {
  statement {
    sid       = "CloudFrontRead"
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.courses.arn}/*"]

    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.courses.arn]
    }
  }
}

resource "aws_s3_bucket_policy" "courses" {
  bucket = aws_s3_bucket.courses.id
  policy = data.aws_iam_policy_document.courses.json
}
