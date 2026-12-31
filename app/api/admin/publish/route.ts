import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { repo } from "@/lib/db";
import { CATALOG_TAG } from "@/lib/storefront";
import { requireAdmin } from "@/lib/auth/require-admin";

export async function POST() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    await repo.publish();
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "No se pudo publicar" }, { status: 500 });
  }
  // El siguiente visitante ya ve el catálogo nuevo
  revalidateTag(CATALOG_TAG, { expire: 0 });
  return NextResponse.json({ ok: true });
}
