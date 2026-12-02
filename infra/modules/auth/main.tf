# Cognito for every role.
#
# - Adults (guardian, teacher, admin) sign in with email or username.
# - Students sign in with username and password, without an email address.
# - Nobody signs up on their own: the API creates accounts (AdminCreateUser),
#   so a student account always comes from a guardian or a school, with the
#   consent recorded.

resource "aws_cognito_user_pool" "this" {
  name           = var.name
  user_pool_tier = "ESSENTIALS"

  alias_attributes         = ["email"]
  auto_verified_attributes = ["email"]

  username_configuration {
    case_sensitive = false
  }

  admin_create_user_config {
    allow_admin_create_user_only = true

    # Invitation for adults (teachers, guardians, admins). Students get no email:
    # their temporary password is handed out by the teacher or guardian.
    invite_message_template {
      email_subject = "Seu acesso à CuriosIA"
      email_message = <<-EOT
        Olá! Você foi convidado para a CuriosIA.<br><br>
        Para entrar, use o seu e-mail e esta senha provisória: <b>{####}</b><br>
        (seu nome de usuário é {username})<br><br>
        No primeiro acesso, você vai criar a sua senha definitiva. A senha provisória vale por 7 dias.
      EOT
      sms_message   = "CuriosIA: usuário {username}, senha provisória {####}"
    }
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

  deletion_protection = var.deletion_protection ? "ACTIVE" : "INACTIVE"
}

resource "aws_cognito_user_group" "role" {
  for_each     = toset(["guardian", "teacher", "student", "admin"])
  name         = each.key
  user_pool_id = aws_cognito_user_pool.this.id
}

# Client used by the frontend (no secret). The Next.js server signs users in with
# USER_PASSWORD_AUTH over TLS and keeps the tokens in httpOnly cookies; SRP stays
# enabled for native clients.
resource "aws_cognito_user_pool_client" "web" {
  name         = "${var.name}-web"
  user_pool_id = aws_cognito_user_pool.this.id

  generate_secret               = false
  explicit_auth_flows           = ["ALLOW_USER_PASSWORD_AUTH", "ALLOW_USER_SRP_AUTH", "ALLOW_REFRESH_TOKEN_AUTH"]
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

# ---------- administrators ----------
# Everyone else is created by the API (invites, students); the admins come from
# here. Cognito sends the invitation (message above) with a temporary password.

resource "aws_cognito_user" "admin" {
  for_each = var.admin_users

  user_pool_id             = aws_cognito_user_pool.this.id
  username                 = each.key
  desired_delivery_mediums = ["EMAIL"]

  attributes = {
    email          = each.value.email
    email_verified = true
    name           = each.value.name
  }
  # No temporary_password: Cognito generates it and emails it, so it never sits in the Terraform state.
}

resource "aws_cognito_user_in_group" "admin" {
  for_each = var.admin_users

  user_pool_id = aws_cognito_user_pool.this.id
  group_name   = aws_cognito_user_group.role["admin"].name
  username     = aws_cognito_user.admin[each.key].username
}
