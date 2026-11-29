# Papel assumido pelo GitHub Actions (OIDC, sem chaves de acesso guardadas).
# Permite apenas: publicar imagens, registrar tarefas, atualizar os serviços,
# publicar os cursos e invalidar o cache do CloudFront. Não altera infraestrutura.

data "aws_iam_openid_connect_provider" "github" {
  url = "https://token.actions.githubusercontent.com"
}

data "aws_iam_policy_document" "confianca" {
  statement {
    actions = ["sts:AssumeRoleWithWebIdentity"]
    principals {
      type        = "Federated"
      identifiers = [data.aws_iam_openid_connect_provider.github.arn]
    }
    condition {
      test     = "StringEquals"
      variable = "token.actions.githubusercontent.com:aud"
      values   = ["sts.amazonaws.com"]
    }
    # só a branch configurada (e o environment do GitHub, se usado) pode fazer deploy
    condition {
      test     = "StringLike"
      variable = "token.actions.githubusercontent.com:sub"
      values   = [
        "repo:${var.repositorio_github}:ref:refs/heads/${var.branch}",
        "repo:${var.repositorio_github}:environment:${var.ambiente_github}",
      ]
    }
  }
}

resource "aws_iam_role" "deploy" {
  name                 = "${var.nome}-github-deploy"
  assume_role_policy   = data.aws_iam_policy_document.confianca.json
  max_session_duration = 3600
}

data "aws_iam_policy_document" "deploy" {
  statement {
    sid       = "LoginEcr"
    actions   = ["ecr:GetAuthorizationToken"]
    resources = ["*"]
  }

  statement {
    sid     = "PublicarImagens"
    actions = [
      "ecr:BatchCheckLayerAvailability",
      "ecr:BatchGetImage",
      "ecr:CompleteLayerUpload",
      "ecr:InitiateLayerUpload",
      "ecr:PutImage",
      "ecr:UploadLayerPart",
      "ecr:DescribeImages",
    ]
    resources = var.repositorios_arn
  }

  statement {
    sid       = "DefinicoesDeTarefa"
    actions   = ["ecs:DescribeTaskDefinition", "ecs:RegisterTaskDefinition"]
    resources = ["*"]
  }

  statement {
    sid       = "AtualizarServicos"
    actions   = ["ecs:UpdateService", "ecs:DescribeServices"]
    resources = ["arn:aws:ecs:*:*:service/${var.cluster}/*"]
  }

  statement {
    sid       = "PassarPapeisDasTarefas"
    actions   = ["iam:PassRole"]
    resources = var.papeis_tarefa_arn
    condition {
      test     = "StringEquals"
      variable = "iam:PassedToService"
      values   = ["ecs-tasks.amazonaws.com"]
    }
  }

  statement {
    sid       = "PublicarCursos"
    actions   = ["s3:ListBucket"]
    resources = [var.bucket_cursos_arn]
  }

  statement {
    sid       = "PublicarCursosObjetos"
    actions   = ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"]
    resources = ["${var.bucket_cursos_arn}/*"]
  }

  statement {
    sid       = "InvalidarCache"
    actions   = ["cloudfront:CreateInvalidation"]
    resources = [var.distribuicao_cursos_arn]
  }
}

resource "aws_iam_role_policy" "deploy" {
  name   = "deploy"
  role   = aws_iam_role.deploy.id
  policy = data.aws_iam_policy_document.deploy.json
}
