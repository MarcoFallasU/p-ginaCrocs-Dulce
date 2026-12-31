import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isAdminEmail } from "@/lib/auth/admin";

/**
 * Defensa en profundidad para los route handlers del panel.
 * Devuelve la respuesta 401 si no hay una sesión de admin válida, o null si se puede continuar.
 */
export async function requireAdmin(): Promise<NextResponse | null> {
  const session = await auth();
  if (!isAdminEmail(session?.user?.email)) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }
  return null;
}
