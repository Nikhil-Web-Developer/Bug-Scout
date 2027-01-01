"use client";

import { ChangeEvent, DragEvent, useMemo, useRef, useState } from "react";
import type { ReviewResponse } from "@/types/review";

type Mode = "paste" | "upload";
type Language = "JavaScript" | "TypeScript" | "Python" | "SQL" | "HTML" | "CSS";

const MAX_FILE_BYTES = 200 * 1024;
const MAX_CODE_CHARS = 200_000;
const ACCEPTED_EXTENSIONS = ["js", "ts", "jsx", "tsx", "py", "sql", "html", "css"];

function languageForFile(name: string): Language {
  const extension = name.split(".").pop()?.toLowerCase();
  if (extension === "ts" || extension === "tsx") return "TypeScript";
  if (extension === "py") return "Python";
  if (extension === "sql") return "SQL";
  if (extension === "html") return "HTML";
  if (extension === "css") return "CSS";
  return "JavaScript";
}

function formatBytes(bytes: number) {
  return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}

export function ReviewInput() {
  const [mode, setMode] = useState<Mode>("paste");
  const [language, setLanguage] = useState<Language>("JavaScript");
  const [pasteCode, setPasteCode] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileCode, setFileCode] = useState("");
  const [error, setError] = useState("");
  const [requestError, setRequestError] = useState("");
  const [notice, setNotice] = useState("");
  const [review, setReview] = useState<ReviewResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const [dragging, setDragging] = useState(false);
  const pickerRef = useRef<HTMLInputElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const inputVersionRef = useRef(0);

  const currentCode = mode === "paste" ? pasteCode : fileCode;
  const currentLanguage = mode === "paste" ? language : file ? languageForFile(file.name) : language;
  const lineCount = useMemo(() => Math.max(1, currentCode.split("\n").length), [currentCode]);
  const pasteError = mode === "paste" && pasteCode.length > MAX_CODE_CHARS
    ? `Code exceeds the ${MAX_CODE_CHARS.toLocaleString("en-US")} character limit.`
    : "";
  const valid = currentCode.trim().length > 0 && !error && !pasteError;

  function chooseMode(next: Mode) {
    inputVersionRef.current += 1;
    setMode(next);
    setError("");
    setNotice("");
    setReview(null);
  }

  async function acceptFile(nextFile?: File) {
    if (!nextFile) return;
    inputVersionRef.current += 1;
    setError("");
    setNotice("");
    setReview(null);
    const extension = nextFile.name.split(".").pop()?.toLowerCase();
    if (!extension || !ACCEPTED_EXTENSIONS.includes(extension)) {
      setError("Unsupported file type. Choose a JS, TS, JSX, TSX, PY, SQL, HTML, or CSS file.");
      return;
    }
    if (nextFile.size > MAX_FILE_BYTES) {
      setError("File is larger than the 200 KB limit.");
      return;
    }
    try {
      const contents = await nextFile.text();
      if (contents.length > MAX_CODE_CHARS) {
        setError(`File contents exceed the ${MAX_CODE_CHARS.toLocaleString("en-US")} character limit.`);
        return;
      }
      setFile(nextFile);
      setFileCode(contents);
      inputVersionRef.current += 1;
    } catch {
      setError("Could not read this file. Try selecting it again.");
    }
  }

  function onPickerChange(event: ChangeEvent<HTMLInputElement>) {
    void acceptFile(event.currentTarget.files?.[0]);
    event.currentTarget.value = "";
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    void acceptFile(event.dataTransfer.files[0]);
  }

  function removeFile() {
    inputVersionRef.current += 1;
    setFile(null);
    setFileCode("");
    setError("");
    setNotice("");
    setReview(null);
  }

  async function runReview() {
    if (!valid || submitting) return;
    setSubmitting(true);
    setError("");
    setRequestError("");
    setNotice("");
    setReview(null);
    setCopyState("idle");
    try {
      const submittedVersion = inputVersionRef.current;
      const response = await fetch("/api/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: {
            type: mode,
            language: currentLanguage,
            code: currentCode,
            ...(mode === "upload" && file ? { filePath: file.name } : {}),
          },
        }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) throw new Error(body?.error?.message ?? "Review request failed. Try again.");
      if (inputVersionRef.current === submittedVersion) setReview(body as ReviewResponse);
    } catch (requestError) {
      setRequestError(requestError instanceof Error ? requestError.message : "Review request failed. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function copyRefactoredCode() {
    if (!review?.stage2.refactoredCode) return;
    try {
      await navigator.clipboard.writeText(review.stage2.refactoredCode);
      setCopyState("copied");
      window.setTimeout(() => setCopyState("idle"), 1800);
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <section className="mx-auto max-w-5xl">
      <div className="border-b border-line pb-5">
        <p className="font-mono text-[11px] uppercase tracking-wide text-muted">Workspace / Review</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-950">New review</h1>
        <p className="mt-1 text-sm text-muted">Provide a source file or paste code to prepare a review.</p>
      </div>

      <div className="mt-7 border border-zinc-300 bg-surface shadow-[0_8px_30px_-28px_rgba(24,24,27,0.4)]">
        <div className="flex items-center justify-between border-b border-line bg-zinc-50/70 px-4">
          <div className="flex gap-5" role="tablist" aria-label="Code input method">
            <button type="button" role="tab" aria-selected={mode === "paste"} onClick={() => chooseMode("paste")}
              className={`h-11 border-b-2 text-[13px] ${mode === "paste" ? "border-accent font-medium text-zinc-900" : "border-transparent text-zinc-500 hover:text-zinc-800"}`}>
              Paste code
            </button>
            <button type="button" role="tab" aria-selected={mode === "upload"} onClick={() => chooseMode("upload")}
              className={`h-11 border-b-2 text-[13px] ${mode === "upload" ? "border-accent font-medium text-zinc-900" : "border-transparent text-zinc-500 hover:text-zinc-800"}`}>
              Upload file
            </button>
          </div>
          <span className="hidden font-mono text-[11px] text-muted sm:block">MAX 200 KB</span>
        </div>

        {mode === "paste" ? (
          <div>
            <div className="flex h-12 items-center justify-between border-b border-line px-4">
              <label htmlFor="language" className="text-xs text-muted">Language</label>
              <select id="language" value={language} onChange={(event) => { inputVersionRef.current += 1; setLanguage(event.target.value as Language); setReview(null); }}
                className="h-8 border border-zinc-300 bg-white px-2 text-xs text-zinc-800 outline-none focus:border-accent focus:ring-2 focus:ring-emerald-100">
                {["JavaScript", "TypeScript", "Python", "SQL", "HTML", "CSS"].map((item) => <option key={item}>{item}</option>)}
              </select>
            </div>
            <div className="flex h-[360px] overflow-hidden bg-white">
              <div ref={gutterRef} aria-hidden="true" className="w-12 shrink-0 overflow-hidden border-r border-line bg-zinc-50 py-3 text-right font-mono text-xs leading-[21px] text-zinc-400">
                {Array.from({ length: lineCount }, (_, index) => <div key={index} className="pr-3">{index + 1}</div>)}
              </div>
              <textarea
                aria-label="Source code"
                spellCheck={false}
                value={pasteCode}
                onChange={(event) => { inputVersionRef.current += 1; setPasteCode(event.target.value); setError(""); setNotice(""); setReview(null); }}
                onScroll={(event) => { if (gutterRef.current) gutterRef.current.scrollTop = event.currentTarget.scrollTop; }}
                placeholder="Paste source code here…"
                className="h-full min-w-0 flex-1 resize-none overflow-auto bg-transparent px-4 py-3 font-mono text-[13px] leading-[21px] text-zinc-800 outline-none placeholder:text-zinc-400 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-600"
              />
            </div>
            <div className="flex h-9 items-center justify-between border-t border-line px-4 font-mono text-[11px] text-muted">
              <span>{pasteCode.length.toLocaleString("en-US")} / {MAX_CODE_CHARS.toLocaleString("en-US")} chars</span>
              <span>{lineCount} {lineCount === 1 ? "line" : "lines"}</span>
            </div>
          </div>
        ) : (
          <div className="p-4">
            <input ref={pickerRef} type="file" accept=".js,.ts,.jsx,.tsx,.py,.sql,.html,.css" onChange={onPickerChange} className="sr-only" aria-label="Choose source file" />
            {!file ? (
              <div
                onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                className={`flex min-h-52 flex-col items-center justify-center border border-dashed px-5 text-center ${dragging ? "border-accent bg-emerald-50/50" : "border-zinc-300 bg-zinc-50/40"}`}
              >
                <p className="text-sm font-medium text-zinc-800">Drop one source file here</p>
                <p className="mt-1 text-xs text-muted">JS, TS, JSX, TSX, PY, SQL, HTML, CSS · up to 200 KB</p>
                <button type="button" onClick={() => pickerRef.current?.click()} className="mt-4 h-8 border border-zinc-300 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50">Browse files</button>
              </div>
            ) : (
              <div className="border border-line">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-zinc-50 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-zinc-800">{file.name}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-muted">{formatBytes(file.size)} <span className="px-1">·</span>{languageForFile(file.name)}</p>
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => pickerRef.current?.click()} className="h-7 border border-line bg-white px-2.5 text-xs text-zinc-700 hover:bg-zinc-50">Replace</button>
                    <button type="button" onClick={removeFile} className="h-7 border border-line bg-white px-2.5 text-xs text-zinc-700 hover:bg-zinc-50">Remove</button>
                  </div>
                </div>
                <div className="flex h-64 overflow-hidden bg-white">
                  <div aria-hidden="true" className="w-12 shrink-0 overflow-hidden border-r border-line bg-zinc-50 py-3 text-right font-mono text-xs leading-[21px] text-zinc-400">
                    {Array.from({ length: lineCount }, (_, index) => <div key={index} className="pr-3">{index + 1}</div>)}
                  </div>
                  <pre className="min-w-0 flex-1 overflow-auto whitespace-pre px-4 py-3 font-mono text-[13px] leading-[21px] text-zinc-800">{fileCode}</pre>
                </div>
                <div className="flex h-9 items-center justify-between border-t border-line px-3 font-mono text-[11px] text-muted">
                  <span>{fileCode.length.toLocaleString("en-US")} chars</span>
                  <span>{lineCount} {lineCount === 1 ? "line" : "lines"}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {(error || pasteError || requestError) && <div role="alert" className="mx-4 mb-4 border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">{error || pasteError || requestError}</div>}
        {notice && <div role="status" className="mx-4 mb-4 border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">{notice}</div>}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-zinc-50/70 px-4 py-3">
          <p className="text-xs text-muted">{valid ? `${currentLanguage} · ${lineCount} ${lineCount === 1 ? "line" : "lines"}` : "Add non-empty code to continue."}</p>
          <button type="button" onClick={runReview} disabled={!valid || submitting}
            className="h-9 min-w-28 bg-accent px-4 text-[13px] font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-zinc-300 disabled:text-zinc-500">
            {submitting ? "Analyzing…" : "Run Review"}
          </button>
        </div>
      </div>
      {review && (
        <section aria-live="polite" className="mt-6 border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wide text-muted">Stage 1 / Static analysis</p>
              <h2 className="mt-1 text-sm font-semibold">{review.stage1.summary}</h2>
            </div>
            <span className="font-mono text-[11px] text-muted">REVIEW {review.reviewId.slice(0, 8)}</span>
          </div>
          {review.stage1.findings.length === 0 ? (
            <p className="px-4 py-5 text-[13px] text-muted">No findings from the available static checks.</p>
          ) : (
            <ul className="divide-y divide-line">
              {review.stage1.findings.map((finding, index) => (
                <li key={`${finding.ruleId}-${finding.line}-${finding.column}-${index}`} className="flex gap-3 px-4 py-3">
                  <span className={`mt-0.5 h-fit border px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${finding.severity === "critical" ? "border-red-200 bg-red-50 text-red-800" : finding.severity === "warning" ? "border-amber-200 bg-amber-50 text-amber-800" : "border-zinc-200 bg-zinc-50 text-zinc-600"}`}>
                    {finding.severity}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                      <p className="text-[13px] font-medium text-zinc-800">{finding.message}</p>
                      <span className="shrink-0 font-mono text-[11px] text-muted">{finding.line}:{finding.column}</span>
                    </div>
                    <p className="mt-1 font-mono text-[10px] text-zinc-500">{finding.ruleId} · {finding.category}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="border-t border-line bg-zinc-50/70 px-4 py-2 font-mono text-[10px] text-muted">Static findings are reported independently from AI review.</div>
        </section>
      )}
      {submitting && (
        <section aria-busy="true" aria-label="Stage 2 review loading" className="mt-4 border border-line bg-surface">
          <div className="border-b border-line px-4 py-3">
            <p className="font-mono text-[11px] uppercase tracking-wide text-muted">Stage 2 / AI review</p>
            <div className="mt-2 h-4 w-56 bg-zinc-200" />
          </div>
          <div className="space-y-3 p-4">
            <div className="h-3 w-full bg-zinc-100" />
            <div className="h-3 w-4/5 bg-zinc-100" />
            <div className="mt-5 h-20 border border-line bg-zinc-50" />
          </div>
        </section>
      )}
      {review && (
        <section aria-live="polite" className="mt-4 border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wide text-muted">Stage 2 / AI review</p>
              <h2 className="mt-1 text-sm font-semibold">{review.stage2.summary}</h2>
            </div>
            <span className={`border px-2 py-1 font-mono text-[10px] uppercase tracking-wide ${review.stage2.status === "completed" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
              {review.stage2.status === "completed" ? "Complete" : "Unavailable"}
            </span>
          </div>
          {review.stage2.error ? (
            <div role="status" className="m-4 border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">{review.stage2.error}</div>
          ) : (
            <div className="divide-y divide-line">
              <div className="grid gap-5 px-4 py-4 md:grid-cols-[minmax(0,1fr)_260px]">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Explanation</h3>
                  <p className="mt-2 whitespace-pre-wrap text-[13px] leading-6 text-zinc-700">{review.stage2.explanation}</p>
                  {review.stage2.documentation && (
                    <div className="mt-4 border-l-2 border-emerald-600 pl-3">
                      <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Generated documentation</h3>
                      <p className="mt-1 whitespace-pre-wrap text-[13px] leading-5 text-zinc-700">{review.stage2.documentation}</p>
                    </div>
                  )}
                </div>
                <div className="border border-line bg-zinc-50 p-3">
                  <div className="flex items-center justify-between gap-3">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Complexity</h3>
                    <span className="text-xs font-medium capitalize text-zinc-800">{review.stage2.complexity.level}</span>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-1" aria-label={`Complexity: ${review.stage2.complexity.level}`}>
                    {["low", "moderate", "high"].map((level) => {
                      const levels = ["low", "moderate", "high"];
                      const active = review.stage2.complexity.level !== "unknown" && levels.indexOf(level) <= levels.indexOf(review.stage2.complexity.level);
                      return <span key={level} className={`h-1.5 ${active ? "bg-emerald-600" : "bg-zinc-200"}`} />;
                    })}
                  </div>
                  <dl className="mt-3 space-y-2 text-[11px] text-zinc-600">
                    <div><dt className="font-medium text-zinc-800">Time</dt><dd className="font-mono">{review.stage2.complexity.time}</dd></div>
                    <div><dt className="font-medium text-zinc-800">Space</dt><dd className="font-mono">{review.stage2.complexity.space}</dd></div>
                    <div><dt className="font-medium text-zinc-800">Cyclomatic</dt><dd>{review.stage2.complexity.cyclomatic}</dd></div>
                  </dl>
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Recommendations</h3>
                  <span className="font-mono text-[10px] text-muted">{review.stage2.issues.length} ISSUES</span>
                </div>
                {review.stage2.issues.length === 0 ? (
                  <p className="px-4 py-4 text-[13px] text-muted">No additional AI findings.</p>
                ) : (
                  <ul className="divide-y divide-line">
                    {review.stage2.issues.map((issue, index) => (
                      <li key={`${issue.category}-${issue.line}-${index}`} className="p-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`border px-1.5 py-0.5 text-[10px] font-medium uppercase ${issue.severity === "critical" ? "border-red-200 bg-red-50 text-red-800" : issue.severity === "warning" ? "border-amber-200 bg-amber-50 text-amber-800" : "border-zinc-200 bg-zinc-50 text-zinc-600"}`}>{issue.severity}</span>
                          <span className="font-mono text-[10px] text-zinc-500">{issue.category}</span>
                          <span className="ml-auto font-mono text-[10px] text-muted">{issue.line === null ? "GENERAL" : `LINE ${issue.line}`}</span>
                        </div>
                        <h4 className="mt-2 text-[13px] font-semibold text-zinc-900">{issue.title}</h4>
                        <p className="mt-1 text-[13px] leading-5 text-zinc-700">{issue.description}</p>
                        <p className="mt-2 text-[12px] leading-5 text-zinc-600"><span className="font-semibold text-zinc-800">Suggested fix: </span>{issue.suggestion}</p>
                        {issue.refactoredSnippet && <pre className="mt-3 overflow-x-auto border border-line bg-zinc-50 p-3 font-mono text-xs leading-5 text-zinc-800">{issue.refactoredSnippet}</pre>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">Refactored code</h3>
                  <button type="button" onClick={copyRefactoredCode} disabled={!review.stage2.refactoredCode}
                    className="h-7 border border-line bg-white px-2.5 text-xs text-zinc-700 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:text-zinc-400">
                    {copyState === "copied" ? "Copied" : "Copy"}
                  </button>
                </div>
                {review.stage2.refactoredCode ? (
                  <pre className="max-h-[520px] overflow-auto bg-zinc-50 p-4 font-mono text-xs leading-5 text-zinc-800">{review.stage2.refactoredCode}</pre>
                ) : <p className="px-4 py-4 text-[13px] text-muted">No refactored code is available.</p>}
                {copyState === "failed" && <p role="status" className="border-t border-line px-4 py-2 text-xs text-amber-800">Clipboard access failed. Select and copy the code manually.</p>}
              </div>
            </div>
          )}
        </section>
      )}
    </section>
  );
}
