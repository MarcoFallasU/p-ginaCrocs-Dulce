import { NextResponse } from "next/server";
import { repo } from "@/lib/db";
import { sanitizeCatalog } from "@/lib/validate";
import { requireAdmin } from "@/lib/auth/require-admin";

/** Borrador actual (o el publicado si no hay cambios) junto con lo publicado. */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const [published, draft] = await Promise.all([repo.getPublished(), repo.getDraft()]);
  return NextResponse.json({ published, draft: draft ?? published });
}

export async function PUT(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const catalog = sanitizeCatalog(await req.json());
    await repo.saveDraft(catalog);
    return NextResponse.json({ draft: catalog });
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "No se pudo guardar" }, { status: 400 });
  }
}
