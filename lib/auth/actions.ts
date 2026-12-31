"use server";

import { signIn, signOut } from "@/auth";

/** Solo se acepta una ruta interna del panel: empieza por /admin y no es «//» ni lleva barras invertidas. */
export async function safeAdminPath(value: unknown): Promise<string> {
  if (typeof value !== "string") return "/admin";
  if (!/^\/admin(?:[/?#]|$)/.test(value) || value.includes("\\") || value.includes("//")) return "/admin";
  return value;
}

/** Inicia sesión con Google y vuelve a la ruta del panel pedida (nunca a una URL externa). */
export async function signInWithGoogle(formData: FormData) {
  const redirectTo = await safeAdminPath(formData.get("callbackUrl"));
  await signIn("google", { redirectTo });
}

/** Cierra la sesión y lleva al login. */
export async function signOutAdmin() {
  await signOut({ redirectTo: "/admin/login" });
}
