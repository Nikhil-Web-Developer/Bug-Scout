import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { z } from "zod";
import { analyzeSource } from "@/lib/static-analysis/analyze";
import { AIReviewError, runAIReview } from "@/lib/ai-review/gemini";
import { getSupabaseAdmin } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const maxDuration = 35;

const MAX_REQUEST_BYTES = 1_000_000;
const requestSchema = z.object({
  source: z.object({
    type: z.enum(["paste", "upload"]),
    language: z.string().min(1).max(40),
    code: z.string().min(1).max(200_000),
    filePath: z.string().max(500).optional(),
  }),
  options: z.object({ includeDocumentation: z.boolean().optional() }).optional(),
});

async function readBoundedBody(request: Request) {
  const declaredLength = Number(request.headers.get("content-length") ?? 0);
  if (declaredLength > MAX_REQUEST_BYTES) throw new Error("request-too-large");
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_REQUEST_BYTES) {
        await reader.cancel();
        throw new Error("request-too-large");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { body.set(chunk, offset); offset += chunk.byteLength; }
  return new TextDecoder().decode(body);
}

export async function POST(request: Request) {
  let rawBody: string;
  try {
    rawBody = await readBoundedBody(request);
  } catch (error) {
    if (error instanceof Error && error.message === "request-too-large") {
      return NextResponse.json({ error: { code: "PAYLOAD_TOO_LARGE", message: "Request body exceeds the 1 MB limit." } }, { status: 413 });
    }
    return NextResponse.json({ error: { code: "INVALID_REQUEST", message: "Request body could not be read." } }, { status: 400 });
  }

  let json: unknown;
  try { json = JSON.parse(rawBody); }
  catch { return NextResponse.json({ error: { code: "INVALID_REQUEST", message: "Request body must be valid JSON." } }, { status: 400 }); }

  const parsed = requestSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "INVALID_REQUEST", message: "Provide source type, language, and non-empty code (up to 200,000 characters)." } }, { status: 400 });
  }

  try {
    const { source } = parsed.data;
    const analysisLanguage = source.language.toLowerCase() === "html/css" && source.filePath?.toLowerCase().endsWith(".css")
      ? "css"
      : source.language;
    const result = analyzeSource(analysisLanguage, source.code);
    const issues = result.findings.map((finding) => ({
      severity: finding.severity,
      category: finding.category,
      title: finding.ruleId,
      description: finding.message,
      location: { filePath: source.filePath ?? null, lineStart: finding.line, lineEnd: finding.line },
      suggestion: null,
    }));
    let stage2;
    try {
      const ai = await runAIReview({ language: analysisLanguage, code: source.code, stage1Findings: result.findings });
      stage2 = { status: "completed" as const, error: null, ...ai };
    } catch (error) {
      const aiError = error instanceof AIReviewError
        ? error
        : new AIReviewError("provider_error", "Gemini review failed unexpectedly.");
      console.error("[BugScout] Stage 2 Gemini review failed", {
        code: aiError.code,
        message: aiError.message,
      });
      stage2 = {
        status: aiError.code,
        error: aiError.code === "not_configured"
          ? "Stage 2 unavailable: GEMINI_API_KEY is not configured. Stage 1 results are available."
          : aiError.code === "timeout"
            ? "Stage 2 timed out. Stage 1 results are available."
            : `Stage 2 failed: ${aiError.message} Stage 1 results are available.`,
        summary: "AI review unavailable.",
        complexity: { level: "unknown" as const, time: "Not evaluated", space: "Not evaluated", cyclomatic: "Not evaluated" },
        explanation: "",
        documentation: "",
        issues: [],
        refactoredCode: "",
      };
    }
    const reviewId = randomUUID();
    const response = {
      reviewId,
      status: "completed",
      stage1: { summary: result.summary, findings: result.findings, issues },
      stage2,
    } as const;
    try {
      const { userId } = await auth();
      if (userId) {
        const { error } = await getSupabaseAdmin().from("reviews").insert({
          id: reviewId,
          user_id: userId,
          source_type: source.type,
          language: source.language,
          file_path: source.filePath ?? null,
          source_code: source.code,
          status: "completed",
          stage1_result: response.stage1,
          stage2_result: response.stage2,
        });
        if (error) throw error;
      }
    } catch (error) {
      console.error("[BugScout] Review completed but could not save history", error);
    }
    return NextResponse.json(response);
  } catch {
    return NextResponse.json({ error: { code: "ANALYSIS_FAILED", message: "Static analysis could not complete for this source." } }, { status: 500 });
  }
}
