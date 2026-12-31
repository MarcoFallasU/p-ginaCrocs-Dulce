/**
 * Quién puede entrar al panel: los correos de la variable ADMIN_EMAILS (separados por coma).
 * Sin la variable, o vacía, nadie entra: es la opción segura por defecto.
 */
export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return adminEmails().includes(email.trim().toLowerCase());
}
