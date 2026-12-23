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
      'A robô Lume acabou de chegar à floresta e confunde tudo. Seu filho ensina essa IA a reconhecer a onça Estrela e o filhote Sombra, corrige os erros dela e dá a palavra final.',
    ageRange: forestGuardians.ageRange,
    color: 'green',
    cover: true,
    status: 'available',
    skills: ['Exemplos e rótulos', 'Fotos boas e variadas', 'Formato vale mais que cor', 'Cuidado com o fundo repetido', 'Saber dizer “não sei”', 'Pessoas revisam'],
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
  'labels-teach': {
    title: 'Exemplos e rótulos ensinam',
    text: 'A Lume aprende com as fotos e com o nome que você dá a cada uma.',
  },
  'mix-the-weather': {
    title: 'Fotos boas e variadas',
    text: 'Foto borrada atrapalha. Sol, sombra e garoa no mesmo álbum ajudam.',
  },
  'shape-beats-color': {
    title: 'Formato vale mais que cor',
    text: 'Cor sozinha engana. Orelhas, focinho e rabo contam quem é.',
  },
  'watch-the-background': {
    title: 'Cuidado com o fundo repetido',
    text: 'A Lume decorou o tronco. Lugares diferentes mostram o que importa.',
  },
  'saying-i-dont-know': {
    title: 'Dizer “não sei” é inteligente',
    text: 'Com pouca certeza, a Lume pede ajuda em vez de chutar.',
  },
  'people-review': {
    title: 'Quem revisa é você',
    text: 'A IA registra e sugere. Uma pessoa confere antes de fechar.',
  },
};

/** Address of a published course package: <COURSES_URL>/<id>/<version>/index.html (never overwritten). */
export function lessonPackageUrl(coursesUrl: string, course: CatalogCourse): string | null {
  return course.manifest ? `${coursesUrl}/${course.id}/${course.manifest.version}/index.html` : null;
}

export function discoveryCount(course: CatalogCourse): number {
  return course.manifest?.lessons.reduce((total, l) => total + l.discoveries.length, 0) ?? 0;
}
