// Commercial details shown on the public site. Review before launch:
// the email address and the prices below are placeholders.

export const CONTACT_EMAIL = 'contato@curiosia.com.br';

export interface Plan {
  id: string;
  name: string;
  price: string;
  period: string;
  description: string;
  features: string[];
  cta: { label: string; href: string };
  featured?: boolean;
}

export const PLANS: Plan[] = [
  {
    id: 'family-monthly',
    name: 'Família mensal',
    price: 'R$ 39',
    period: '/mês',
    description: 'Para experimentar sem compromisso.',
    features: ['Até 3 filhos', 'Todos os cursos disponíveis', 'Painel do responsável', 'Cancele quando quiser'],
    cta: { label: 'Assinar o plano mensal', href: `mailto:${CONTACT_EMAIL}?subject=Plano%20Fam%C3%ADlia%20mensal` },
  },
  {
    id: 'family-yearly',
    name: 'Família anual',
    price: 'R$ 29',
    period: '/mês, cobrado por ano',
    description: 'O ano todo, com os cursos novos incluídos.',
    features: ['Até 3 filhos', 'Todos os cursos, inclusive os que forem lançados', 'Painel do responsável', 'Economia de 25%'],
    cta: { label: 'Assinar o plano anual', href: `mailto:${CONTACT_EMAIL}?subject=Plano%20Fam%C3%ADlia%20anual` },
    featured: true,
  },
  {
    id: 'school',
    name: 'Escola',
    price: 'Sob consulta',
    period: '',
    description: 'Preço por aluno, conforme o número de turmas.',
    features: ['Turmas ilimitadas', 'Painel do professor', 'Formação para os professores', 'Relatório para a coordenação'],
    cta: { label: 'Falar com a CuriosIA', href: '/schools#contact' },
  },
];
