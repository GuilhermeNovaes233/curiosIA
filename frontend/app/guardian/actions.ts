'use server';

import { redirect } from 'next/navigation';
import { ApiError, createChild } from '@/lib/data';
import { requireRole } from '@/lib/session';

export interface ChildFormState {
  error?: string;
}

const USERNAME = /^[a-z0-9][a-z0-9.]{2,19}$/;

export async function createChildAction(_prev: ChildFormState, form: FormData): Promise<ChildFormState> {
  const session = await requireRole('guardian', '/login');
  const name = String(form.get('name') ?? '').trim();
  const birthYear = Number(form.get('birthYear'));
  const username = String(form.get('username') ?? '').trim().toLowerCase();
  const password = String(form.get('password') ?? '');
  const thisYear = new Date().getFullYear();

  if (name.length < 2 || name.length > 80) return { error: 'Digite o nome do seu filho.' };
  if (!Number.isInteger(birthYear) || birthYear < thisYear - 17 || birthYear > thisYear - 6)
    return { error: 'A CuriosIA é para quem tem de 6 a 17 anos. Confira o ano de nascimento.' };
  if (!USERNAME.test(username))
    return { error: 'O nome de usuário precisa ter de 3 a 20 letras minúsculas, números ou pontos, sem espaços.' };
  if (password.length < 8 || !/[a-z]/.test(password) || !/\d/.test(password))
    return { error: 'A senha precisa ter pelo menos 8 caracteres, com letras minúsculas e números.' };
  if (form.get('consent') !== 'on') return { error: 'Para criar a conta, confirme o consentimento.' };

  let childId: string;
  try {
    const child = await createChild(session, { name, birthYear, username, password, consent: true });
    childId = child.id;
  } catch (error) {
    if (error instanceof ApiError && error.status === 409) return { error: 'Esse nome de usuário já existe. Escolha outro.' };
    return { error: 'Não foi possível criar a conta agora. Tente de novo em instantes.' };
  }
  redirect(`/guardian/children/${childId}?created=1`);
}
