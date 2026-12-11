// Shapes shared by src/app/signup/actions.ts (a "use server" module, which
// may export only async functions) and the client components that call it.

export type SignUpFormState =
  | { error: string }
  | { success: true; email: string; next: string | null }
  | null;

export type ResendResult = { sent: true } | { error: string };
