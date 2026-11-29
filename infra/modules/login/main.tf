# Cognito para todos os perfis.
#
# - Adultos (responsável, professor, admin) entram com e-mail ou nome de usuário.
# - Alunos entram com nome de usuário e senha, sem e-mail.
# - Ninguém se cadastra sozinho: a API cria as contas (AdminCreateUser), o que
#   garante que a conta do aluno nasce do cadastro feito pelo responsável ou
#   pela escola, com o consentimento registrado.

resource "aws_cognito_user_pool" "this" {
  name           = var.nome
  user_pool_tier = "ESSENTIALS"

  alias_attributes         = ["email"]
  auto_verified_attributes = ["email"]

  username_configuration {
    case_sensitive = false
  }

  admin_create_user_config {
    allow_admin_create_user_only = true
  }

  password_policy {
    minimum_length                   = 8
    require_lowercase                = true
    require_numbers                  = true
    require_uppercase                = false
    require_symbols                  = false
    temporary_password_validity_days = 7
  }

  account_recovery_setting {
    recovery_mechanism {
      name     = "verified_email"
      priority = 1
    }
  }

  deletion_protection = var.protecao_exclusao ? "ACTIVE" : "INACTIVE"
}

resource "aws_cognito_user_group" "perfil" {
  for_each     = toset(["responsavel", "professor", "aluno", "admin"])
  name         = each.key
  user_pool_id = aws_cognito_user_pool.this.id
}

# cliente usado pelo frontend (sem segredo, fluxo SRP)
resource "aws_cognito_user_pool_client" "web" {
  name         = "${var.nome}-web"
  user_pool_id = aws_cognito_user_pool.this.id

  generate_secret               = false
  explicit_auth_flows           = ["ALLOW_USER_SRP_AUTH", "ALLOW_REFRESH_TOKEN_AUTH"]
  prevent_user_existence_errors = "ENABLED"
  enable_token_revocation       = true

  access_token_validity  = 60
  id_token_validity      = 60
  refresh_token_validity = 30

  token_validity_units {
    access_token  = "minutes"
    id_token      = "minutes"
    refresh_token = "days"
  }
}
