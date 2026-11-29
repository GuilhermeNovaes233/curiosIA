import type { SchoolStatus, UserStatus } from '@curiosia/contracts';

export const SCHOOL_STATUS: Record<SchoolStatus, { label: string; tag: string }> = {
  pilot: { label: 'Piloto', tag: 'tag-soon' },
  active: { label: 'Ativa', tag: 'tag-ok' },
  paused: { label: 'Pausada', tag: 'tag-muted' },
};

export const USER_STATUS: Record<UserStatus, { label: string; tag: string }> = {
  active: { label: 'Ativo', tag: 'tag-ok' },
  invited: { label: 'Convidado', tag: 'tag-soon' },
  disabled: { label: 'Desativado', tag: 'tag-muted' },
};

export const date = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
