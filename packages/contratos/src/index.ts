/**
 * Contratos compartilhados entre backend, frontend e cursos.
 * Tudo que atravessa uma fronteira (API, iframe da aula) é definido aqui.
 */

/** Perfis de acesso; espelham os grupos do Cognito. */
export const PERFIS = ['responsavel', 'professor', 'aluno', 'admin'] as const;
export type Perfil = (typeof PERFIS)[number];

/** Manifesto de um curso (cursos/<id>/curso.json). */
export interface ManifestoCurso {
  id: string;
  versao: string;
  titulo: string;
  faixaEtaria: [number, number];
  bncc: string[];
  aulas: ManifestoAula[];
}

export interface ManifestoAula {
  id: string;
  titulo: string;
  minutos: number;
  descobertas: string[];
}

/** Mensagens que a aula (dentro do iframe) envia para a plataforma. */
export type MensagemDaAula =
  | { tipo: 'pronta'; curso: string; versao: string; aula: string }
  | { tipo: 'descoberta'; curso: string; aula: string; descoberta: string }
  | { tipo: 'salvar'; curso: string; aula: string; estado: unknown }
  | { tipo: 'concluida'; curso: string; aula: string };

/** Mensagens que a plataforma envia para a aula. */
export type MensagemParaAula =
  | { tipo: 'iniciar'; estadoSalvo?: unknown; descobertas: string[] }
  | { tipo: 'pausar' };

const TIPOS_DA_AULA = new Set(['pronta', 'descoberta', 'salvar', 'concluida']);

/** Validação mínima de mensagens recebidas por postMessage (nunca confie no iframe). */
export function ehMensagemDaAula(dado: unknown): dado is MensagemDaAula {
  if (typeof dado !== 'object' || dado === null) return false;
  const m = dado as Record<string, unknown>;
  return typeof m.tipo === 'string' && TIPOS_DA_AULA.has(m.tipo) && typeof m.curso === 'string';
}
