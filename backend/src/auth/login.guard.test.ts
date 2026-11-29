import 'reflect-metadata';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ForbiddenException, ServiceUnavailableException, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { LoginGuard } from './login.guard';
import type { VerificadorCognito, Usuario } from './verificador-cognito';

function verificadorFalso(opcoes: { configurado?: boolean; usuario?: Usuario } = {}) {
  return {
    configurado: opcoes.configurado ?? true,
    async verificar(token: string) {
      if (token !== 'valido' || !opcoes.usuario) throw new Error('token inválido');
      return opcoes.usuario;
    },
  } as unknown as VerificadorCognito;
}

function contexto(authorization: string | undefined, perfisExigidos?: string[]) {
  const req: Record<string, unknown> = { headers: { authorization } };
  const handler = () => undefined;
  if (perfisExigidos) Reflect.defineMetadata('perfis', perfisExigidos, handler);
  return {
    req,
    ctx: {
      switchToHttp: () => ({ getRequest: () => req }),
      getHandler: () => handler,
      getClass: () => class {},
    } as never,
  };
}

const responsavel: Usuario = { id: 'u1', nomeUsuario: 'ana', perfis: ['responsavel'] };
const aluno: Usuario = { id: 'u2', nomeUsuario: 'bipo123', perfis: ['aluno'] };

test('sem Cognito configurado, recusa tudo (falha fechado)', async () => {
  const g = new LoginGuard(verificadorFalso({ configurado: false }), new Reflector());
  await assert.rejects(g.canActivate(contexto('Bearer valido').ctx), ServiceUnavailableException);
});

test('sem token: 401', async () => {
  const g = new LoginGuard(verificadorFalso({ usuario: responsavel }), new Reflector());
  await assert.rejects(g.canActivate(contexto(undefined).ctx), UnauthorizedException);
});

test('token inválido: 401', async () => {
  const g = new LoginGuard(verificadorFalso({ usuario: responsavel }), new Reflector());
  await assert.rejects(g.canActivate(contexto('Bearer falso').ctx), UnauthorizedException);
});

test('token válido sem exigência de perfil: entra e anexa o usuário', async () => {
  const g = new LoginGuard(verificadorFalso({ usuario: aluno }), new Reflector());
  const { req, ctx } = contexto('Bearer valido');
  assert.equal(await g.canActivate(ctx), true);
  assert.deepEqual(req.usuario, aluno);
});

test('aluno numa rota só de adultos: 403', async () => {
  const g = new LoginGuard(verificadorFalso({ usuario: aluno }), new Reflector());
  await assert.rejects(
    g.canActivate(contexto('Bearer valido', ['responsavel', 'professor', 'admin']).ctx),
    ForbiddenException,
  );
});

test('responsável numa rota de adultos: entra', async () => {
  const g = new LoginGuard(verificadorFalso({ usuario: responsavel }), new Reflector());
  assert.equal(await g.canActivate(contexto('Bearer valido', ['responsavel', 'professor']).ctx), true);
});
