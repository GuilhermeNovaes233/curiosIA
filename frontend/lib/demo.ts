// Demo data for local development (`pnpm dev` without Cognito).
// Lives in server memory and resets when the dev server restarts.
// Names, schools and numbers are fictional.
import type {
  AdminUser,
  Classroom,
  CourseProgress,
  NewAdult,
  NewChild,
  NewClassroom,
  NewClassroomStudent,
  NewSchool,
  ProgressEvent,
  Role,
  School,
  Student,
  CreatedStudentLogin,
  StudentPasswordReset,
} from '@curiosia/contracts';
import { MAX_CHILDREN_PER_GUARDIAN } from '@curiosia/contracts';

interface DemoUser {
  id: string;
  username: string;
  name: string;
  email?: string;
  roles: Role[];
}

export const DEMO_USERS: Record<Role, DemoUser> = {
  guardian: { id: 'g-1', username: 'marina', name: 'Marina Souza', email: 'marina@exemplo.com', roles: ['guardian'] },
  teacher: { id: 't-1', username: 'ricardo', name: 'Ricardo Alves', email: 'ricardo@horizonte.edu.br', roles: ['teacher'] },
  student: { id: 's-1', username: 'lia.souza', name: 'Lia', roles: ['student'] },
  admin: { id: 'a-1', username: 'guilherme', name: 'Guilherme', email: 'guilherme@curiosia.com.br', roles: ['admin'] },
};

const COURSE = 'teach-the-robot';
const LESSONS = ['bipo-knows-nothing', 'bad-examples', 'unfair-bipo', 'does-it-understand', 'my-classifier'];
const DISCOVERIES = [
  ['learns-from-examples', 'more-examples'],
  ['garbage-in-garbage-out'],
  ['bias', 'diversity'],
  ['similar-not-understanding'],
  ['train-test-improve'],
];

function daysAgo(days: number) {
  return new Date(Date.now() - days * 86_400_000).toISOString();
}

function progress(lessonsDone: number, lastDaysAgo: number, extraDiscovery = false): CourseProgress[] {
  const discoveries = DISCOVERIES.slice(0, lessonsDone).flat();
  if (extraDiscovery && DISCOVERIES[lessonsDone]) discoveries.push(DISCOVERIES[lessonsDone][0]);
  return [
    {
      courseId: COURSE,
      completedLessons: LESSONS.slice(0, lessonsDone),
      discoveries,
      lastActivityAt: lessonsDone || extraDiscovery ? daysAgo(lastDaysAgo) : undefined,
    },
  ];
}

function student(id: string, name: string, username: string, birthYear: number, avatar: Student['avatar'], p: CourseProgress[]): Student {
  return { id, name, username, birthYear, avatar, progress: p };
}

interface Store {
  students: Student[];
  children: Record<string, string[]>;
  classrooms: (Omit<Classroom, 'students'> & { studentIds: string[]; teacherId: string })[];
  schools: School[];
  users: AdminUser[];
  seq: number;
}

function seed(): Store {
  const students = [
    student('s-1', 'Lia Souza', 'lia.souza', 2016, 'purple', progress(2, 1, true)),
    student('s-2', 'Theo Souza', 'theo.souza', 2018, 'orange', progress(1, 4)),
    student('s-3', 'Ana Beatriz Lima', 'ana.lima', 2015, 'green', progress(5, 2)),
    student('s-4', 'Bruno Okada', 'bruno.okada', 2015, 'blue', progress(3, 0)),
    student('s-5', 'Clara Mendes', 'clara.mendes', 2015, 'pink', progress(3, 3)),
    student('s-6', 'Davi Ribeiro', 'davi.ribeiro', 2015, 'yellow', progress(1, 9)),
    student('s-7', 'Enzo Ferraz', 'enzo.ferraz', 2015, 'purple', progress(0, 0)),
    student('s-8', 'Helena Duarte', 'helena.duarte', 2016, 'orange', progress(2, 1)),
    student('s-9', 'Isaac Nogueira', 'isaac.nogueira', 2016, 'green', progress(4, 2)),
    student('s-10', 'Júlia Prado', 'julia.prado', 2016, 'blue', progress(2, 5)),
    student('s-11', 'Miguel Tavares', 'miguel.tavares', 2016, 'pink', progress(0, 0)),
  ];
  return {
    students,
    children: { 'g-1': ['s-1', 's-2'] },
    classrooms: [
      { id: 'c-1', name: '5º ano A', schoolId: 'sch-1', schoolName: 'Colégio Horizonte', grade: '5º ano', courseId: COURSE, studentIds: ['s-3', 's-4', 's-5', 's-6', 's-7'], teacherId: 't-1' },
      { id: 'c-2', name: '4º ano B', schoolId: 'sch-1', schoolName: 'Colégio Horizonte', grade: '4º ano', courseId: COURSE, studentIds: ['s-8', 's-9', 's-10', 's-11'], teacherId: 't-1' },
    ],
    schools: [
      { id: 'sch-1', name: 'Colégio Horizonte', city: 'São Paulo', status: 'pilot', classrooms: 2, students: 9, contactEmail: 'coordenacao@horizonte.edu.br' },
      { id: 'sch-2', name: 'Escola Vila Aprendiz', city: 'Santo André', status: 'pilot', classrooms: 1, students: 24, contactEmail: 'contato@vilaaprendiz.edu.br' },
      { id: 'sch-3', name: 'Instituto Ipê', city: 'Campinas', status: 'pilot', classrooms: 3, students: 71, contactEmail: 'pedagogico@institutoipe.edu.br' },
    ],
    users: [
      { id: 'a-1', name: 'Guilherme', login: 'guilherme@curiosia.com.br', roles: ['admin'], status: 'active', createdAt: daysAgo(60) },
      { id: 't-1', name: 'Ricardo Alves', login: 'ricardo@horizonte.edu.br', roles: ['teacher'], status: 'active', createdAt: daysAgo(30) },
      { id: 't-2', name: 'Patrícia Gomes', login: 'patricia@vilaaprendiz.edu.br', roles: ['teacher'], status: 'invited', createdAt: daysAgo(2) },
      { id: 'g-1', name: 'Marina Souza', login: 'marina@exemplo.com', roles: ['guardian'], status: 'active', createdAt: daysAgo(20) },
      ...students.map<AdminUser>((s) => ({ id: s.id, name: s.name, login: s.username, roles: ['student'], status: 'active', createdAt: daysAgo(18) })),
    ],
    seq: 100,
  };
}

// Kept on globalThis so hot reload in dev does not wipe what was created.
const globalStore = globalThis as unknown as { __curiosiaDemo?: Store };
const db = (globalStore.__curiosiaDemo ??= seed());

const nextId = (prefix: string) => `${prefix}-${++db.seq}`;
const byId = (id: string) => db.students.find((s) => s.id === id);

function tempPassword() {
  const words = ['robo', 'pixel', 'bipo', 'cometa', 'faisca', 'orbita'];
  return `${words[Math.floor(Math.random() * words.length)]}${Math.floor(1000 + Math.random() * 9000)}`;
}

export const demo = {
  student: (id: string) => byId(id) ?? null,

  recordProgress(studentId: string, event: ProgressEvent) {
    const s = byId(studentId);
    if (!s || event.type === 'save') return;
    let p = s.progress.find((x) => x.courseId === event.courseId);
    if (!p) s.progress.push((p = { courseId: event.courseId, completedLessons: [], discoveries: [] }));
    if (event.type === 'discovery' && !p.discoveries.includes(event.discovery)) p.discoveries.push(event.discovery);
    if (event.type === 'completed' && !p.completedLessons.includes(event.lessonId)) p.completedLessons.push(event.lessonId);
    p.lastActivityAt = new Date().toISOString();
  },

  children: (guardianId: string) => (db.children[guardianId] ?? []).map(byId).filter((s): s is Student => !!s),

  child: (guardianId: string, childId: string) => (db.children[guardianId]?.includes(childId) ? byId(childId) ?? null : null),

  createChild(guardianId: string, input: NewChild): Student {
    if ((db.children[guardianId]?.length ?? 0) >= MAX_CHILDREN_PER_GUARDIAN) throw new Error('children-limit');
    if (db.students.some((s) => s.username === input.username)) throw new Error('username-taken');
    const s = student(nextId('s'), input.name, input.username, input.birthYear, 'purple', []);
    db.students.push(s);
    (db.children[guardianId] ??= []).push(s.id);
    db.users.push({ id: s.id, name: s.name, login: s.username, roles: ['student'], status: 'active', createdAt: new Date().toISOString() });
    return s;
  },

  classrooms(teacherId: string): Classroom[] {
    return db.classrooms
      .filter((c) => c.teacherId === teacherId)
      .map(({ studentIds, teacherId: _t, ...c }) => ({ ...c, students: studentIds.map(byId).filter((s): s is Student => !!s) }));
  },

  classroom(teacherId: string, id: string) {
    return demo.classrooms(teacherId).find((c) => c.id === id) ?? null;
  },

  createClassroom(teacherId: string, input: NewClassroom): Classroom {
    const c = { id: nextId('c'), schoolId: 'sch-1', schoolName: 'Colégio Horizonte', teacherId, studentIds: [], ...input };
    db.classrooms.push(c);
    return { ...c, students: [] };
  },

  addClassroomStudent(teacherId: string, classroomId: string, input: NewClassroomStudent): CreatedStudentLogin {
    const c = db.classrooms.find((x) => x.id === classroomId && x.teacherId === teacherId);
    if (!c) throw new Error('not-found');
    const base = input.name
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    let username = [base[0], base.at(-1)].filter(Boolean).join('.');
    if (db.students.some((s) => s.username === username)) username += db.seq;
    const s = student(nextId('s'), input.name, username, input.birthYear, 'blue', []);
    db.students.push(s);
    c.studentIds.push(s.id);
    return { student: s, username, temporaryPassword: tempPassword() };
  },

  resetStudentPassword(teacherId: string, classroomId: string, studentId: string): StudentPasswordReset {
    const c = db.classrooms.find((x) => x.id === classroomId && x.teacherId === teacherId);
    const s = c?.studentIds.includes(studentId) ? byId(studentId) : undefined;
    if (!s) throw new Error('not-found');
    return { username: s.username, temporaryPassword: tempPassword() };
  },

  overview() {
    const recent = db.students.filter((s) => s.progress.some((p) => p.lastActivityAt && Date.now() - Date.parse(p.lastActivityAt) < 7 * 86_400_000));
    return {
      schools: db.schools.length,
      classrooms: db.schools.reduce((t, s) => t + s.classrooms, 0),
      students: db.schools.reduce((t, s) => t + s.students, 0) + (db.children['g-1']?.length ?? 0),
      activeStudentsLast7Days: recent.length,
      lessonsCompletedLast7Days: recent.reduce((t, s) => t + s.progress.reduce((n, p) => n + p.completedLessons.length, 0), 0),
    };
  },

  schools: () => db.schools,

  createSchool(input: NewSchool): School {
    const s = { id: nextId('sch'), classrooms: 0, students: 0, ...input };
    db.schools.push(s);
    return s;
  },

  users: () => db.users,

  inviteAdult(input: NewAdult): AdminUser {
    const u: AdminUser = { id: nextId('u'), name: input.name, login: input.email, roles: [input.role], status: 'invited', createdAt: new Date().toISOString() };
    db.users.unshift(u);
    return u;
  },
};
