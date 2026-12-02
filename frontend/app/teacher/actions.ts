'use server';

import { redirect } from 'next/navigation';
import type { CreatedStudentLogin, StudentPasswordReset } from '@curiosia/contracts';
import { addClassroomStudent, createClassroom, resetStudentPassword } from '@/lib/data';
import { getCourse } from '@/lib/catalog';
import { requireRole } from '@/lib/session';
import { GRADES } from './grades';

export interface ClassroomFormState {
  error?: string;
}

export async function createClassroomAction(_prev: ClassroomFormState, form: FormData): Promise<ClassroomFormState> {
  const session = await requireRole('teacher', '/login');
  const name = String(form.get('name') ?? '').trim();
  const grade = String(form.get('grade') ?? '');
  const courseId = String(form.get('courseId') ?? '');
  if (name.length < 2 || name.length > 60) return { error: 'Dê um nome para a turma, como “5º ano A”.' };
  if (!GRADES.includes(grade)) return { error: 'Escolha o ano da turma.' };
  if (getCourse(courseId)?.status !== 'available') return { error: 'Escolha um curso disponível.' };

  let id: string;
  try {
    id = (await createClassroom(session, { name, grade, courseId })).id;
  } catch {
    return { error: 'Não foi possível criar a turma agora. Tente de novo em instantes.' };
  }
  redirect(`/teacher/classrooms/${id}`);
}

export interface StudentFormState {
  error?: string;
  created?: CreatedStudentLogin;
}

export async function addStudentAction(_prev: StudentFormState, form: FormData): Promise<StudentFormState> {
  const session = await requireRole('teacher', '/login');
  const classroomId = String(form.get('classroomId') ?? '');
  const name = String(form.get('name') ?? '').trim();
  const birthYear = Number(form.get('birthYear'));
  const thisYear = new Date().getFullYear();
  if (name.length < 2 || name.length > 80) return { error: 'Digite o nome do aluno.' };
  if (!Number.isInteger(birthYear) || birthYear < thisYear - 17 || birthYear > thisYear - 8)
    return { error: 'Confira o ano de nascimento: a CuriosIA é para alunos de 8 a 17 anos.' };
  try {
    return { created: await addClassroomStudent(session, classroomId, { name, birthYear }) };
  } catch {
    return { error: 'Não foi possível cadastrar o aluno agora. Tente de novo em instantes.' };
  }
}

export interface ResetPasswordState {
  error?: string;
  reset?: StudentPasswordReset;
}

export async function resetStudentPasswordAction(_prev: ResetPasswordState, form: FormData): Promise<ResetPasswordState> {
  const session = await requireRole('teacher', '/login');
  const classroomId = String(form.get('classroomId') ?? '');
  const studentId = String(form.get('studentId') ?? '');
  try {
    return { reset: await resetStudentPassword(session, classroomId, studentId) };
  } catch {
    return { error: 'Não foi possível gerar a nova senha agora. Tente de novo em instantes.' };
  }
}
