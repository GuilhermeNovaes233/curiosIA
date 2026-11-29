import { SetMetadata } from '@nestjs/common';
import type { Perfil } from '@curiosia/contratos';

export const CHAVE_PERFIS = 'perfis';

/** Restringe a rota a um ou mais perfis. Sem o decorator, basta estar logado. */
export const Perfis = (...perfis: Perfil[]) => SetMetadata(CHAVE_PERFIS, perfis);
