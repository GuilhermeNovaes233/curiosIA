import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { LoginGuard, type RequisicaoAutenticada } from './login.guard';
import { Perfis } from './perfis.decorator';

@Controller('eu')
@UseGuards(LoginGuard)
export class EuController {
  /** Quem está logado: GET /api/eu */
  @Get()
  eu(@Req() req: RequisicaoAutenticada) {
    return req.usuario;
  }

  /** Exemplo de rota só para adultos: GET /api/eu/painel */
  @Get('painel')
  @Perfis('responsavel', 'professor', 'admin')
  painel(@Req() req: RequisicaoAutenticada) {
    return { mensagem: `Olá, ${req.usuario.nomeUsuario}` };
  }
}
