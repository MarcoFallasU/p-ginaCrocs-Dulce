import { NextResponse } from "next/server";
import { repo } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/require-admin";

export async function POST() {
  const denied = await requireAdmin();
  if (denied) return denied;
  await repo.discardDraft();
  return NextResponse.json({ ok: true });
}
