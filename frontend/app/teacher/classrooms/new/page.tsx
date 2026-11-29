import Link from 'next/link';
import { PageHead } from '@/components/PortalShell';
import { NewClassroomForm } from './NewClassroomForm';
import { COURSES } from '@/lib/catalog';

export const metadata = { title: 'Nova turma' };

export default function NewClassroomPage() {
  const courses = COURSES.filter((c) => c.status === 'available').map((c) => ({ id: c.id, title: c.title, ages: c.ageRange }));
  return (
    <>
      <PageHead crumb={<Link href="/teacher">Minhas turmas</Link>} title="Nova turma" subtitle="Depois de criar, você cadastra os alunos." />
      <div className="panel" style={{ maxWidth: 640 }}>
        <NewClassroomForm courses={courses} />
      </div>
    </>
  );
}
