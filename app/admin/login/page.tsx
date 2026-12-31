import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { isAdminEmail } from "@/lib/auth/admin";
import { safeAdminPath, signInWithGoogle } from "@/lib/auth/actions";
import Button from "@/components/Button";
import { GoogleIcon } from "@/components/Icons";
import Logo from "@/components/Logo";

export const metadata: Metadata = { title: "Entrar · Dulce Crocs", robots: { index: false, follow: false } };

export default function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; callbackUrl?: string }> }) {
  return (
    <main style={{ minHeight: "100vh", boxSizing: "border-box", background: "#F3E8F9", color: "#34184A", fontWeight: 600, fontSize: 16, lineHeight: 1.5, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
      {/* Los datos de ejecución (URL y sesión) se leen dentro de Suspense */}
      <Suspense fallback={<Card />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginContent({ searchParams }: { searchParams: Promise<{ error?: string; callbackUrl?: string }> }) {
  const { error, callbackUrl } = await searchParams;
  const redirectTo = await safeAdminPath(callbackUrl);

  // Con sesión válida no tiene sentido ver el login
  const session = await auth();
  if (isAdminEmail(session?.user?.email)) redirect(redirectTo);

  const message = error === "AccessDenied" ? "Esa cuenta no tiene acceso al panel" : error ? "No se pudo iniciar sesión. Inténtalo de nuevo" : null;
  return <Card message={message} redirectTo={redirectTo} />;
}

function Card({ message = null, redirectTo = "/admin" }: { message?: string | null; redirectTo?: string }) {
  return (
    <section style={{ width: "100%", maxWidth: 420, boxSizing: "border-box", background: "#FFFFFF", borderRadius: 28, boxShadow: "0 10px 30px rgba(52,24,74,.06)", padding: "40px clamp(24px,5vw,40px)", display: "flex", flexDirection: "column", alignItems: "center", gap: 24 }}>
      <Logo size={64} />
      <h1 style={{ margin: 0, fontFamily: "var(--font-bagel), system-ui, sans-serif", fontWeight: 400, fontSize: 40, lineHeight: 1.1, color: "#34184A" }}>Entrar</h1>
      {message && <p role="alert" style={{ margin: 0, width: "100%", boxSizing: "border-box", padding: "12px 16px", borderRadius: 8, background: "#FDEBA0", color: "#3B3A16", fontWeight: 700, textAlign: "center" }}>{message}</p>}
      <form action={signInWithGoogle} style={{ width: "100%", display: "flex" }}>
        <input type="hidden" name="callbackUrl" value={redirectTo} />
        <Button type="submit" style={{ width: "100%" }}>
          {/* El logo de Google lleva fondo blanco para que se vean sus colores sobre el botón oscuro */}
          <span style={{ flex: "none", width: 28, height: 28, borderRadius: "50%", background: "#FFFFFF", display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
            <GoogleIcon />
          </span>
          Continuar con Google
        </Button>
      </form>
      <Link href="/" className="hq-text" style={{ minHeight: 44, display: "inline-flex", alignItems: "center", color: "#34184A", fontSize: 15, fontWeight: 700, textDecoration: "underline" }}>Volver a la tienda</Link>
    </section>
  );
}
