import type { Metadata } from "next";
import { AdminProvider } from "@/components/admin/AdminProvider";
import { Suspense } from "react";
import { auth } from "@/auth";
import AdminShell, { AdminShellFallback } from "@/components/admin/AdminShell";

export const metadata: Metadata = { title: "Administración · Dulce Crocs", robots: { index: false, follow: false } };

// El layout no se vuelve a montar al cambiar de pestaña: cabecera, pestañas y datos permanecen, solo cambia el contenido.
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminProvider>
      {/* El fallback es el mismo shell: aunque se muestre, cabecera y pestañas no desaparecen */}
      <Suspense fallback={<AdminShellFallback />}>
        <SessionShell>{children}</SessionShell>
      </Suspense>
    </AdminProvider>
  );
}

/** Lee la sesión (dato de ejecución, por eso va dentro de Suspense) y se la pasa al shell. */
async function SessionShell({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const user = { name: session?.user?.name ?? null, email: session?.user?.email ?? null };
  return <AdminShell user={user}>{children}</AdminShell>;
}
