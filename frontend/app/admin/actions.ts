'use server';

import { redirect } from 'next/navigation';
import type { NewAdult, SchoolStatus } from '@curiosia/contracts';
import { createSchool, inviteAdult } from '@/lib/data';
import { requireRole } from '@/lib/session';

export interface AdminFormState {
  error?: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STATUSES: SchoolStatus[] = ['pilot', 'active', 'paused'];
const ADULT_ROLES: NewAdult['role'][] = ['guardian', 'teacher', 'admin'];

export async function createSchoolAction(_prev: AdminFormState, form: FormData): Promise<AdminFormState> {
  const session = await requireRole('admin', '/login');
  const name = String(form.get('name') ?? '').trim();
  const city = String(form.get('city') ?? '').trim();
  const status = String(form.get('status')) as SchoolStatus;
  const contactEmail = String(form.get('contactEmail') ?? '').trim();
  if (name.length < 2 || city.length < 2) return { error: 'Preencha o nome e a cidade da escola.' };
  if (!STATUSES.includes(status)) return { error: 'Escolha a situação da escola.' };
  if (!EMAIL.test(contactEmail)) return { error: 'Digite um e-mail de contato válido.' };
  try {
    await createSchool(session, { name, city, status, contactEmail });
  } catch {
    return { error: 'Não foi possível salvar a escola agora.' };
  }
  redirect('/admin/schools?created=1');
}

export async function inviteAdultAction(_prev: AdminFormState, form: FormData): Promise<AdminFormState> {
  const session = await requireRole('admin', '/login');
  const name = String(form.get('name') ?? '').trim();
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  const role = String(form.get('role')) as NewAdult['role'];
  const schoolId = String(form.get('schoolId') ?? '') || undefined;
  if (name.length < 2) return { error: 'Digite o nome da pessoa.' };
  if (!EMAIL.test(email)) return { error: 'Digite um e-mail válido.' };
  if (!ADULT_ROLES.includes(role)) return { error: 'Escolha o perfil.' };
  if (role === 'teacher' && !schoolId) return { error: 'Professores precisam de uma escola.' };
  try {
    await inviteAdult(session, { name, email, role, schoolId });
  } catch {
    return { error: 'Não foi possível enviar o convite agora.' };
  }
  redirect('/admin/users?invited=1');
}
