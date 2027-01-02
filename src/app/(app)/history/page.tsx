import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DeleteReviewButton } from "./[id]/delete-review-button";

export const dynamic = "force-dynamic";

type ReviewRow = {
  id: string;
  source_type?: string | null;
  language?: string | null;
  file_path?: string | null;
  stage1_result?: unknown;
  stage2_result?: unknown;
  created_at: string;
};

export default async function HistoryPage() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("[HistoryPage] Supabase error:", JSON.stringify(error, null, 2));
    throw new Error(
      `Could not load review history (${error.code ?? "DB_ERROR"}): ${error.message}`
    );
  }

  const reviews = (data ?? []) as ReviewRow[];

  return (
    <main className="mx-auto max-w-5xl px-6 py-8">
      <div className="mb-6 flex items-center justify-between border-b border-zinc-200 pb-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-900">Review History</h1>
          <p className="text-xs text-zinc-500">Saved BugScout runs for your account.</p>
        </div>
        <span className="font-mono text-xs text-zinc-500">{reviews.length} runs</span>
      </div>

      {reviews.length === 0 ? (
        <div className="rounded border border-zinc-200 bg-white p-8 text-center text-sm text-zinc-500">
          No saved reviews yet. Run a review in{" "}
          <span className="font-mono text-zinc-800">/review</span> to see it here.
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <article
              key={review.id}
              className="rounded border border-zinc-200 bg-white p-4 transition-colors hover:border-zinc-300"
            >
              <div className="flex items-center justify-between gap-4">
                <Link href={`/history/${review.id}`} className="min-w-0 flex-1">
                  <div className="font-mono text-xs font-medium text-zinc-900">
                    {review.file_path || review.source_type || "snippet"}
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-zinc-500">
                    {review.language ?? "unknown"} / {new Date(review.created_at).toLocaleString()}
                  </div>
                </Link>
                <DeleteReviewButton id={review.id} />
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
