import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const { data, error } = await getSupabaseAdmin().from("reviews")
      .select("id, source_type, language, file_path, stage1_result, stage2_result, created_at")
      .eq("user_id", userId).order("created_at", { ascending: false });
    if (error) throw error;
    const reviews = (data ?? []).map((row) => {
      const stage1 = row.stage1_result as { findings?: unknown[] } | null;
      const stage2 = row.stage2_result as { status?: string } | null;
      return {
        id: row.id,
        source_type: row.source_type,
        language: row.language,
        file_path: row.file_path,
        stage1_findings_count: stage1?.findings?.length ?? 0,
        stage2_status: stage2?.status ?? "unavailable",
        created_at: row.created_at,
      };
    });
    return NextResponse.json({ reviews });
  } catch (error) {
    console.error("[BugScout] Could not list reviews", error);
    return NextResponse.json({ error: "Could not load review history." }, { status: 500 });
  }
}
