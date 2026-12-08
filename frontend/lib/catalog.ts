import type { CourseManifest } from '@curiosia/contracts';
import forestGuardiansJson from '../../courses/forest-guardians/course.json';

const forestGuardians = forestGuardiansJson as unknown as CourseManifest;

/**
 * Course catalog shown on the site and in the portals.
 * Published courses take their lessons from courses/<id>/course.json, the same
 * manifest the course package ships with. Upcoming courses only have marketing text.
 */

export interface CatalogCourse {
  id: string;
  title: string;
  summary: string;
  ageRange: [number, number];
  /** Accent of the course cover (design-system/tokens.json: blue, green, pink, orange). */
  color: 'blue' | 'green' | 'pink' | 'orange';
  status: 'available' | 'soon';
  skills: string[];
  manifest?: CourseManifest;
}

export const COURSES: CatalogCourse[] = [
  {
    id: forestGuardians.id,
    title: forestGuardians.title,
    summary:
      'As câmeras de um parque tiraram 10 mil fotos. Seu filho ensina a Lume, uma IA, a achar as onças, vê ela errar e descobre por quê.',
    ageRange: forestGuardians.ageRange,
    color: 'green',
    status: 'available',
    skills: ['Como uma IA aprende', 'Qualidade dos dados', 'Viés e justiça', 'Atalhos errados', 'Pessoas e IA juntas'],
    manifest: forestGuardians,
  },
  {
    id: 'how-ai-sees',
    title: 'Como a IA enxerga',
    summary: 'Pixels, padrões e por que um computador confunde um cachorro com um bolinho.',
    ageRange: [9, 13],
    color: 'blue',
    status: 'soon',
    skills: ['Imagens viram números', 'Reconhecer padrões', 'Quando a visão falha'],
  },
  {
    id: 'talking-machines',
    title: 'Máquinas que conversam',
    summary: 'Como um chatbot escolhe a próxima palavra, e por que ele às vezes inventa respostas com toda a confiança.',
    ageRange: [12, 17],
    color: 'pink',
    status: 'soon',
    skills: ['Prever a próxima palavra', 'Alucinações', 'Perguntar bem'],
  },
  {
    id: 'ai-and-me',
    title: 'A IA e eu',
    summary: 'Privacidade, deepfakes e decisões automáticas: o que a IA pode decidir sobre você e o que fazer a respeito.',
    ageRange: [13, 17],
    color: 'orange',
    status: 'soon',
    skills: ['Meus dados', 'Verdadeiro ou gerado?', 'Quem decide?'],
  },
];

export function getCourse(id: string): CatalogCourse | undefined {
  return COURSES.find((c) => c.id === id);
}

/** What each discovery means, in the words shown to students. */
export const DISCOVERIES: Record<string, { title: string; text: string }> = {
  'learns-from-examples': {
    title: 'A IA aprende com exemplos',
    text: 'Ninguém escreveu regras para a Lume. Ela aprendeu com as fotos que você marcou.',
  },
  'more-examples': {
    title: 'Mais exemplos, menos chute',
    text: 'Com poucos exemplos a IA chuta. Com mais fotos, e de bichos diferentes, ela acerta.',
  },
  'garbage-in-garbage-out': {
    title: 'Lixo entra, lixo sai',
    text: 'Foto borrada, escura ou tampada ensina errado. Antes de treinar uma IA, a gente limpa os dados.',
  },
  bias: {
    title: 'A IA só conhece o que viu',
    text: 'A Lume nunca tinha visto uma onça-preta e achou que não era onça. Quem fica de fora dos exemplos sai prejudicado.',
  },
  diversity: {
    title: 'Exemplos variados deixam a IA mais justa',
    text: 'Com fotos de onça-pintada e de onça-preta, a Lume reconhece as duas.',
  },
  'similar-not-understanding': {
    title: 'Parecer não é ser',
    text: 'A Lume achou que uma almofada com manchas era onça. A IA acha coisas parecidas, mas não entende o que elas são.',
  },
  'train-test-improve': {
    title: 'Treinar, testar, melhorar',
    text: 'Quem faz IA treina, testa com exemplos novos, encontra os erros e treina de novo.',
  },
  'people-and-ai': {
    title: 'IA e pessoas trabalham juntas',
    text: 'A IA olha milhares de fotos rapidinho. Quando ela fica em dúvida, uma pessoa confere.',
  },
};

/** Address of a published course package: <COURSES_URL>/<id>/<version>/index.html (never overwritten). */
export function lessonPackageUrl(coursesUrl: string, course: CatalogCourse): string | null {
  return course.manifest ? `${coursesUrl}/${course.id}/${course.manifest.version}/index.html` : null;
}

export function discoveryCount(course: CatalogCourse): number {
  return course.manifest?.lessons.reduce((total, l) => total + l.discoveries.length, 0) ?? 0;
}
