import { Injectable, Logger } from '@nestjs/common';
import { CognitoJwtVerifier } from 'aws-jwt-verify';
import { PERFIS, type Perfil } from '@curiosia/contratos';

export interface Usuario {
  id: string;
  nomeUsuario: string;
  perfis: Perfil[];
}

/** Valida o access token emitido pelo Cognito (assinatura, emissor, cliente e validade). */
@Injectable()
export class VerificadorCognito {
  private readonly logger = new Logger(VerificadorCognito.name);
  private readonly verificador;

  constructor() {
    const userPoolId = process.env.COGNITO_USER_POOL_ID;
    const clientId = process.env.COGNITO_CLIENT_ID;
    if (!userPoolId || !clientId) {
      this.logger.warn('COGNITO_USER_POOL_ID/COGNITO_CLIENT_ID ausentes: rotas protegidas vão recusar tudo');
      this.verificador = null;
      return;
    }
    this.verificador = CognitoJwtVerifier.create({ userPoolId, clientId, tokenUse: 'access' });
  }

  get configurado() {
    return this.verificador !== null;
  }

  async verificar(token: string): Promise<Usuario> {
    if (!this.verificador) throw new Error('Cognito não configurado');
    const p = await this.verificador.verify(token);
    const grupos = (p['cognito:groups'] as string[] | undefined) ?? [];
    return {
      id: p.sub,
      nomeUsuario: String(p.username ?? ''),
      perfis: grupos.filter((g): g is Perfil => (PERFIS as readonly string[]).includes(g)),
    };
  }
}
