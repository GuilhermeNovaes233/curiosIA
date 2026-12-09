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
  /** Cover art in public/courses/<id>.webp (2:1, with a <id>-704.webp copy). Without it the cover is shapes in the course color. */
  cover?: boolean;
  status: 'available' | 'soon';
  skills: string[];
  manifest?: CourseManifest;
}

export const COURSES: CatalogCourse[] = [
  {
    id: forestGuardians.id,
    title: forestGuardians.title,
    summary:
      'A trilha do parque abre amanhã e a onça Estrela anda por aí com o filhote. Seu filho ensina a Lume, uma IA, a achar as onças, confere os erros dela e decide onde fechar a trilha.',
    ageRange: forestGuardians.ageRange,
    color: 'green',
    cover: true,
    status: 'available',
    skills: ['Como uma IA aprende', 'Conferir os erros da IA', 'Exemplos que faltam', 'Exemplos variados', 'Pessoas decidem'],
    manifest: forestGuardians,
  },
  {
    id: 'how-ai-sees',
    title: 'Como a IA enxerga',
    summary: 'Pixels, padrões e por que um computador confunde um cachorro com um bolinho.',
    ageRange: [9, 13],
    color: 'blue',
    cover: true,
    status: 'soon',
    skills: ['Imagens viram números', 'Reconhecer padrões', 'Quando a visão falha'],
  },
  {
    id: 'talking-machines',
    title: 'Máquinas que conversam',
    summary: 'Como um chatbot escolhe a próxima palavra, e por que ele às vezes inventa respostas com toda a confiança.',
    ageRange: [12, 17],
    color: 'pink',
    cover: true,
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
    text: 'Ninguém escreveu regras para a Lume. Ela aprendeu com as fotos que você separou.',
  },
  'ai-makes-mistakes': {
    title: 'A IA erra, e alguém precisa conferir',
    text: 'A Lume confundiu um gato com uma onça. Você conferiu e achou o erro.',
  },
  'missing-examples': {
    title: 'Se falta exemplo, a IA não reconhece',
    text: 'Todas as onças dos exemplos eram amarelas. Por isso a Lume não reconheceu o filhote de onça-preta.',
  },
  'varied-examples': {
    title: 'Bons exemplos são variados',
    text: 'Com onças de várias cores e bichos parecidos que não são onça, a Lume aprendeu a diferença.',
  },
  'people-decide': {
    title: 'A IA ajuda, as pessoas decidem',
    text: 'A Lume olhou 10 mil fotos. Mas quem juntou as pistas e decidiu foi você.',
  },
};

/** Address of a published course package: <COURSES_URL>/<id>/<version>/index.html (never overwritten). */
export function lessonPackageUrl(coursesUrl: string, course: CatalogCourse): string | null {
  return course.manifest ? `${coursesUrl}/${course.id}/${course.manifest.version}/index.html` : null;
}

export function discoveryCount(course: CatalogCourse): number {
  return course.manifest?.lessons.reduce((total, l) => total + l.discoveries.length, 0) ?? 0;
}
