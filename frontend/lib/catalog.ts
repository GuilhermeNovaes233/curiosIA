import type { CourseManifest } from '@curiosia/contracts';
import teachTheRobotJson from '../../courses/teach-the-robot/course.json';

const teachTheRobot = teachTheRobotJson as unknown as CourseManifest;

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
    id: teachTheRobot.id,
    title: teachTheRobot.title,
    summary:
      'Seu filho ensina uma IA com exemplos, vê ela errar quando os exemplos são ruins e descobre por que uma IA pode ser injusta.',
    ageRange: teachTheRobot.ageRange,
    color: 'green',
    status: 'available',
    skills: ['Como uma IA aprende', 'Qualidade dos dados', 'Viés e justiça', 'Treinar, testar, melhorar'],
    manifest: teachTheRobot,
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
    text: 'Ninguém programa cada resposta. Você mostra exemplos e ela encontra o padrão.',
  },
  'more-examples': {
    title: 'Mais exemplos, menos chute',
    text: 'Com poucos exemplos a IA adivinha. Com muitos e variados, ela acerta mais.',
  },
  'garbage-in-garbage-out': {
    title: 'Lixo entra, lixo sai',
    text: 'Se os exemplos estão errados, a IA aprende errado, e com toda a confiança.',
  },
  bias: {
    title: 'A IA copia nossos tropeços',
    text: 'Quando os exemplos deixam gente de fora, a IA trata essas pessoas pior.',
  },
  diversity: {
    title: 'Exemplos de todo mundo',
    text: 'Uma IA justa precisa aprender com exemplos variados, de pessoas diferentes.',
  },
  'similar-not-understanding': {
    title: 'Parecer não é entender',
    text: 'A IA acha coisas parecidas. Isso não quer dizer que ela entende o que elas são.',
  },
  'train-test-improve': {
    title: 'Treinar, testar, melhorar',
    text: 'Quem faz IA testa com exemplos novos, encontra os erros e treina de novo.',
  },
};

/** Address of a published course package: <COURSES_URL>/<id>/<version>/index.html (never overwritten). */
export function lessonPackageUrl(coursesUrl: string, course: CatalogCourse): string | null {
  return course.manifest ? `${coursesUrl}/${course.id}/${course.manifest.version}/index.html` : null;
}

export function discoveryCount(course: CatalogCourse): number {
  return course.manifest?.lessons.reduce((total, l) => total + l.discoveries.length, 0) ?? 0;
}
