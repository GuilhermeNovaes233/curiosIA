// Static demo (GitHub Pages): there is no server, so next.config.mjs swaps every
// server-action module (lib/actions/auth.ts, app/*/actions.ts) for this file.
// Each action keeps its name and answers that nothing is saved.

const NOTHING_SAVED = 'Esta é uma demonstração com dados de exemplo: nada é salvo.';

export async function signInAction() {
  return { error: 'Nesta demonstração não há login de verdade. Use os botões de demonstração logo abaixo.' };
}
export async function newPasswordAction() {
  return { error: NOTHING_SAVED };
}
export async function forgotPasswordAction() {
  return { error: 'Nesta demonstração não há envio de e-mail.' };
}
export async function signOutAction() {}
export async function demoSignInAction() {}
export async function createChildAction() {
  return { error: NOTHING_SAVED };
}
export async function setChildPasswordAction() {
  return { error: NOTHING_SAVED };
}
export async function createClassroomAction() {
  return { error: NOTHING_SAVED };
}
export async function addStudentAction() {
  return { error: NOTHING_SAVED };
}
export async function resetStudentPasswordAction() {
  return { error: NOTHING_SAVED };
}
export async function createSchoolAction() {
  return { error: NOTHING_SAVED };
}
export async function inviteAdultAction() {
  return { error: NOTHING_SAVED };
}
export async function recordProgressAction() {
  return { ok: true };
}
