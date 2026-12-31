import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import { isAdminEmail } from "@/lib/auth/admin";

/**
 * Inicio de sesión del panel de administración con Google.
 * Variables: AUTH_SECRET, AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET y ADMIN_EMAILS (ver docs/autenticacion.md).
 * Solo entran las cuentas de ADMIN_EMAILS con el correo verificado por Google; cualquier otra cuenta se rechaza.
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  pages: { signIn: "/admin/login", error: "/admin/login" },
  callbacks: {
    signIn({ profile }) {
      return profile?.email_verified === true && isAdminEmail(profile.email);
    },
  },
});
