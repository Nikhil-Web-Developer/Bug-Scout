import Link from "next/link";
import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { getSupabaseAdmin } from "@/lib/supabase/server";
import { DeleteReviewButton } from "./delete-review-button";

export const dynamic = "force-dynamic";
type Issue = { severity?: string; category?: string; title?: string; description?: string; line?: number | null; suggestion?: string | null };

export default async function ReviewDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth();
  if (!userId) return null;
  const { id } = await params;
  const { data, error } = await getSupabaseAdmin().from("reviews").select("id, source_type, language, file_path, source_code, stage1_result, stage2_result, created_at")
    .eq("id", id).eq("user_id", userId).maybeSingle();
  if (error) throw new Error("Could not load review.");
  if (!data) notFound();
  const stage1 = (data.stage1_result ?? {}) as { summary?: string; findings?: Array<{ ruleId?: string; category?: string; severity?: string; line?: number; message?: string }> };
  const stage2 = (data.stage2_result ?? {}) as { status?: string; error?: string | null; summary?: string; explanation?: string; documentation?: string; refactoredCode?: string; issues?: Issue[] };

  return <section className="mx-auto max-w-5xl">
    <Link href="/history" className="text-xs text-muted hover:text-zinc-900">← Review history</Link>
    <div className="mt-3 flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
      <div><p className="font-mono text-[11px] uppercase tracking-wide text-muted">{data.language} · {data.file_path || (data.source_type === "paste" ? "Pasted code" : "Uploaded file")}</p><h1 className="mt-2 text-xl font-semibold tracking-tight">Review details</h1><p className="mt-1 text-sm text-muted">{new Date(data.created_at).toLocaleString()}</p></div>
      <DeleteReviewButton id={data.id} />
    </div>
    <div className="mt-6 space-y-6">
      <section className="border border-line bg-surface p-5"><h2 className="text-sm font-semibold">Stage 1 · Static analysis</h2><p className="mt-2 text-sm text-zinc-600">{stage1.summary || "No summary available."}</p><ul className="mt-4 divide-y divide-zinc-100">{(stage1.findings ?? []).map((finding, i) => <li key={`${finding.ruleId}-${i}`} className="py-3 text-[13px]"><div className="flex flex-wrap gap-x-2 text-xs text-muted"><span className="font-medium uppercase text-emerald-700">{finding.severity}</span><span>{finding.category}</span>{finding.line ? <span>Line {finding.line}</span> : null}</div><p className="mt-1 font-medium text-zinc-800">{finding.ruleId}</p><p className="mt-1 text-zinc-600">{finding.message}</p></li>)}</ul>{!stage1.findings?.length && <p className="mt-3 text-sm text-muted">No findings.</p>}</section>
      <section className="border border-line bg-surface p-5"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-semibold">Stage 2 · AI review</h2><span className="font-mono text-[10px] uppercase text-muted">{stage2.status || "Unavailable"}</span></div>{stage2.error && <p className="mt-3 border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{stage2.error}</p>}<p className="mt-3 text-sm text-zinc-700">{stage2.summary || "No AI summary available."}</p>{stage2.explanation && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-600">{stage2.explanation}</p>}{stage2.documentation && <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-600">{stage2.documentation}</p>}<ul className="mt-3 divide-y divide-zinc-100">{(stage2.issues ?? []).map((issue, i) => <li key={`${issue.title}-${i}`} className="py-3 text-[13px]"><p className="font-medium text-zinc-800">{issue.title || issue.category} {issue.line ? <span className="font-normal text-muted">· line {issue.line}</span> : null}</p><p className="mt-1 text-zinc-600">{issue.description}</p>{issue.suggestion && <p className="mt-1 text-emerald-800">Suggestion: {issue.suggestion}</p>}</li>)}</ul>{stage2.refactoredCode && <div className="mt-5"><h3 className="text-xs font-semibold uppercase tracking-wide text-muted">Refactored code</h3><pre className="mt-2 max-h-[32rem] overflow-auto border border-line bg-zinc-950 p-4 text-xs leading-5 text-zinc-100"><code>{stage2.refactoredCode}</code></pre></div>}</section>
      <details className="border border-line bg-surface"><summary className="cursor-pointer px-5 py-3 text-sm font-medium">Original source</summary><pre className="max-h-[32rem] overflow-auto border-t border-line bg-zinc-950 p-4 text-xs leading-5 text-zinc-100"><code>{data.source_code}</code></pre></details>
    </div>
  </section>;
}
