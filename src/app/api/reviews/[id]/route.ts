import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    const { data, error } = await getSupabaseAdmin().from("reviews").select("id, source_type, language, file_path, source_code, stage1_result, stage2_result, created_at")
      .eq("id", id).eq("user_id", userId).maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Review not found." }, { status: 404 });
    return NextResponse.json({ review: data });
  } catch (error) {
    console.error("[BugScout] Could not load review", error);
    return NextResponse.json({ error: "Could not load review." }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  try {
    const { data, error } = await getSupabaseAdmin().from("reviews").delete()
      .eq("id", id).eq("user_id", userId).select("id").maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Review not found." }, { status: 404 });
    return NextResponse.json({ deleted: true });
  } catch (error) {
    console.error("[BugScout] Could not delete review", error);
    return NextResponse.json({ error: "Could not delete review." }, { status: 500 });
  }
}
