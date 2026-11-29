import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import type { Perfil } from '@curiosia/contratos';
import { CHAVE_PERFIS } from './perfis.decorator';
import { VerificadorCognito, type Usuario } from './verificador-cognito';

export type RequisicaoAutenticada = Request & { usuario: Usuario };

/** Exige token válido e, se a rota pedir, um dos perfis. Falha fechado. */
@Injectable()
export class LoginGuard implements CanActivate {
  constructor(
    private readonly verificador: VerificadorCognito,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<RequisicaoAutenticada>();
    if (!this.verificador.configurado) throw new ServiceUnavailableException('Login indisponível');

    const [tipo, token] = (req.headers.authorization ?? '').split(' ');
    if (tipo !== 'Bearer' || !token) throw new UnauthorizedException();

    try {
      req.usuario = await this.verificador.verificar(token);
    } catch {
      throw new UnauthorizedException();
    }

    const exigidos = this.reflector.getAllAndOverride<Perfil[] | undefined>(CHAVE_PERFIS, [
      ctx.getHandler(),
      ctx.getClass(),
    ]);
    if (exigidos?.length && !exigidos.some((p) => req.usuario.perfis.includes(p))) {
      throw new ForbiddenException();
    }
    return true;
  }
}
