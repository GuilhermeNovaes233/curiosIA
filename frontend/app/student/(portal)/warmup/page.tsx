import { MouseWarmup } from '@/components/MouseWarmup';
import { requireRole } from '@/lib/session';

export const metadata = { title: 'Treino do mouse' };

export default async function WarmupPage() {
  await requireRole('student', '/login/student');
  return <MouseWarmup />;
}
