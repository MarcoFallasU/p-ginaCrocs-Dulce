import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isAdminEmail } from "@/lib/auth/admin";

const LOGIN_PATH = "/admin/login";

/**
 * Protege el panel: solo entra una sesión cuyo correo siga en ADMIN_EMAILS
 * (se revalida en cada petición porque la lista puede cambiar tras iniciar sesión).
 */
export const proxy = auth((req) => {
  const { pathname, search } = req.nextUrl;
  const esAdmin = isAdminEmail(req.auth?.user?.email);

  if (pathname === LOGIN_PATH) {
    return esAdmin ? NextResponse.redirect(new URL("/admin", req.nextUrl)) : NextResponse.next();
  }

  if (esAdmin) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  }

  const login = new URL(LOGIN_PATH, req.nextUrl);
  login.searchParams.set("callbackUrl", pathname + search);
  return NextResponse.redirect(login);
});

export const config = {
  matcher: ["/admin/:path*", "/api/admin/:path*", "/api/upload"],
};
