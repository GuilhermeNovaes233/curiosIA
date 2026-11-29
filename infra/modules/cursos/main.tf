# Pacotes estáticos dos cursos (HTML, JS, imagens), versionados por pasta:
#   s3://<bucket>/ensine-o-robo/1.2.0/index.html
# O bucket é privado; só o CloudFront lê (Origin Access Control).

resource "aws_s3_bucket" "cursos" {
  bucket_prefix = "${var.nome}-cursos-"
  force_destroy = !var.protecao_exclusao
}

resource "aws_s3_bucket_public_access_block" "cursos" {
  bucket                  = aws_s3_bucket.cursos.id
  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_versioning" "cursos" {
  bucket = aws_s3_bucket.cursos.id
  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "cursos" {
  bucket = aws_s3_bucket.cursos.id
  rule {
    id     = "limpeza"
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

resource "aws_s3_bucket_server_side_encryption_configuration" "cursos" {
  bucket = aws_s3_bucket.cursos.id
  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
  }
}

resource "aws_cloudfront_origin_access_control" "cursos" {
  name                              = "${var.nome}-cursos"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

data "aws_cloudfront_cache_policy" "otimizada" {
  name = "Managed-CachingOptimized"
}

resource "aws_cloudfront_response_headers_policy" "cursos" {
  name = "${var.nome}-cursos"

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
    # os cursos só podem ser abertos em iframe pelos domínios da plataforma
    content_security_policy {
      content_security_policy = "frame-ancestors ${join(" ", var.origens_permitidas)}"
      override                = true
    }
  }
}

resource "aws_cloudfront_distribution" "cursos" {
  enabled             = true
  comment             = "${var.nome} cursos"
  is_ipv6_enabled     = true
  http_version        = "http2and3"
  default_root_object = "index.html"
  # PriceClass_All é a única classe que inclui os pontos de presença da América do Sul
  price_class = "PriceClass_All"

  origin {
    domain_name              = aws_s3_bucket.cursos.bucket_regional_domain_name
    origin_id                = "s3-cursos"
    origin_access_control_id = aws_cloudfront_origin_access_control.cursos.id
  }

  default_cache_behavior {
    target_origin_id           = "s3-cursos"
    viewer_protocol_policy     = "redirect-to-https"
    allowed_methods            = ["GET", "HEAD", "OPTIONS"]
    cached_methods             = ["GET", "HEAD"]
    compress                   = true
    cache_policy_id            = data.aws_cloudfront_cache_policy.otimizada.id
    response_headers_policy_id = aws_cloudfront_response_headers_policy.cursos.id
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

data "aws_iam_policy_document" "cursos" {
  statement {
    sid       = "LeituraPeloCloudFront"
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.cursos.arn}/*"]

    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.cursos.arn]
    }
  }
}

resource "aws_s3_bucket_policy" "cursos" {
  bucket = aws_s3_bucket.cursos.id
  policy = data.aws_iam_policy_document.cursos.json
}
