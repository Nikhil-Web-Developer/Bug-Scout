import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";

export default async function LandingPage() {
  const { userId } = await auth();
  if (userId) redirect("/review");

  return <main className="min-h-screen bg-[#FAFAFA] text-zinc-900">
    <header className="border-b border-zinc-200/80 bg-white/80">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5" aria-label="BugScout home">
          <span className="grid size-8 place-items-center border border-zinc-300 bg-white text-sm font-semibold tracking-tight">B</span>
          <span className="text-[15px] font-semibold tracking-tight">BugScout</span>
        </Link>
        <div className="flex items-center gap-2">
          <Link href="/sign-in" className="flex h-9 items-center px-3 text-[13px] font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900">Sign in</Link>
          <Link href="/sign-up" className="flex h-9 items-center bg-emerald-700 px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-emerald-800">Sign up</Link>
        </div>
      </div>
    </header>

    <section className="mx-auto max-w-6xl px-5 pb-12 pt-16 sm:px-8 sm:pb-16 sm:pt-24">
      <div className="mx-auto max-w-3xl text-center">
        <p className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-500"><span className="size-1.5 rounded-full bg-emerald-600" />A practical code review workspace</p>
        <h1 className="mt-5 text-4xl font-semibold tracking-[-0.045em] text-zinc-950 sm:text-6xl sm:leading-[1.05]">Catch bugs before they ship.</h1>
        <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-zinc-600 sm:text-lg sm:leading-8">Run instant static checks, then get a structured code review with actionable fixes and refactored code. Keep every review in one searchable history.</p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link href="/sign-up" className="flex h-10 items-center bg-emerald-700 px-4 text-sm font-medium text-white transition-colors hover:bg-emerald-800">Get started <span aria-hidden="true" className="ml-1">→</span></Link>
          <Link href="/sign-in" className="flex h-10 items-center border border-zinc-300 bg-white px-4 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50">Sign in</Link>
        </div>
      </div>

      <div className="mx-auto mt-14 max-w-5xl border border-zinc-300 bg-white shadow-[0_12px_36px_-28px_rgba(24,24,27,0.35)] sm:mt-16">
        <div className="flex h-11 items-center justify-between border-b border-zinc-200 bg-zinc-50/80 px-4 sm:px-5">
          <div className="flex items-center gap-2"><span className="size-2 rounded-full bg-zinc-300"/><span className="size-2 rounded-full bg-zinc-300"/><span className="size-2 rounded-full bg-zinc-300"/></div>
          <span className="font-mono text-[10px] tracking-wide text-zinc-500">BUGSCOUT / REVIEW</span>
          <span className="hidden items-center gap-1.5 font-mono text-[10px] uppercase tracking-wide text-emerald-700 sm:flex"><span className="size-1.5 rounded-full bg-emerald-600"/>Complete</span>
        </div>
        <div className="grid md:grid-cols-[1.05fr_0.95fr]">
          <div className="min-w-0 border-b border-zinc-200 md:border-b-0 md:border-r">
            <div className="flex h-11 items-center justify-between border-b border-zinc-200 px-4 sm:px-5"><span className="text-xs font-medium text-zinc-700">Source</span><span className="font-mono text-[10px] text-zinc-500">src/checkout.ts</span></div>
            <div className="overflow-x-auto bg-white py-4 font-mono text-[11px] leading-[1.9] sm:text-xs">
              <div className="grid grid-cols-[36px_minmax(0,1fr)]"><span className="pr-3 text-right text-zinc-400">12</span><code className="whitespace-pre text-zinc-700"><span className="font-medium text-emerald-800">export async function</span> checkout(cart) {'{'}</code></div>
              <div className="grid grid-cols-[36px_minmax(0,1fr)] bg-amber-50/70"><span className="pr-3 text-right text-zinc-400">13</span><code className="whitespace-pre text-zinc-800">  <span className="font-medium text-emerald-800">const</span> total = cart.items.reduce(sum, 0);</code></div>
              <div className="grid grid-cols-[36px_minmax(0,1fr)]"><span className="pr-3 text-right text-zinc-400">14</span><code className="whitespace-pre text-zinc-700">  <span className="font-medium text-emerald-800">await</span> charge(total);</code></div>
              <div className="grid grid-cols-[36px_minmax(0,1fr)] bg-red-50/60"><span className="pr-3 text-right text-zinc-400">15</span><code className="whitespace-pre text-zinc-800">  <span className="font-medium text-emerald-800">return</span> cart.items[0].id;</code></div>
              <div className="grid grid-cols-[36px_minmax(0,1fr)]"><span className="pr-3 text-right text-zinc-400">16</span><code className="whitespace-pre text-zinc-700">{'}'}</code></div>
            </div>
            <div className="border-t border-zinc-200 px-4 py-2.5 font-mono text-[10px] text-zinc-500 sm:px-5">TYPESCRIPT <span className="px-1.5 text-zinc-300">/</span> 5 LINES</div>
          </div>
          <div className="min-w-0">
            <div className="flex h-11 items-center border-b border-zinc-200 px-4 sm:px-5"><span className="text-xs font-medium text-zinc-700">Findings</span><span className="ml-2 border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[10px] text-zinc-500">2</span></div>
            <div className="divide-y divide-zinc-100">
              <article className="p-4 sm:p-5"><div className="flex items-center gap-2"><span className="border border-amber-200 bg-amber-50 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wide text-amber-800">Warning</span><span className="font-mono text-[10px] text-zinc-400">STATIC · L13</span></div><h2 className="mt-2 text-[13px] font-medium text-zinc-900">Empty cart is not handled</h2><p className="mt-1 text-xs leading-5 text-zinc-600">The reduce call has no initial value, and the first item is accessed below.</p></article>
              <article className="p-4 sm:p-5"><div className="flex items-center gap-2"><span className="border border-zinc-200 bg-zinc-50 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wide text-zinc-600">Review</span><span className="font-mono text-[10px] text-zinc-400">STRUCTURED · L14</span></div><h2 className="mt-2 text-[13px] font-medium text-zinc-900">Validate totals before charging</h2><p className="mt-1 text-xs leading-5 text-zinc-600">Reject negative or non-finite totals, then return the completed charge result.</p></article>
            </div>
            <div className="border-t border-zinc-200 bg-zinc-50/70 px-4 py-2.5 font-mono text-[10px] text-zinc-500 sm:px-5">STAGE 2 <span className="px-1.5 text-zinc-300">/</span> REFACTORED CODE READY</div>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-12 grid max-w-5xl border-y border-zinc-200 sm:grid-cols-3 sm:divide-x sm:divide-zinc-200">
        <article className="py-5 sm:px-5 sm:py-6"><p className="font-mono text-[10px] tracking-[0.12em] text-zinc-500">01 / STATIC CHECKS</p><h2 className="mt-2 text-sm font-semibold tracking-tight">Fast feedback, right away.</h2><p className="mt-1.5 text-[13px] leading-5 text-zinc-600">Catch common bugs and risky patterns as soon as you submit code.</p></article>
        <article className="border-t border-zinc-200 py-5 sm:border-t-0 sm:px-5 sm:py-6"><p className="font-mono text-[10px] tracking-[0.12em] text-zinc-500">02 / DEEP REVIEW</p><h2 className="mt-2 text-sm font-semibold tracking-tight">Find the next improvement.</h2><p className="mt-1.5 text-[13px] leading-5 text-zinc-600">Get structured explanations, complexity notes, and a refactored version.</p></article>
        <article className="border-t border-zinc-200 py-5 sm:border-t-0 sm:px-5 sm:py-6"><p className="font-mono text-[10px] tracking-[0.12em] text-zinc-500">03 / REVIEW HISTORY</p><h2 className="mt-2 text-sm font-semibold tracking-tight">Pick up where you left off.</h2><p className="mt-1.5 text-[13px] leading-5 text-zinc-600">Keep past findings and code together in your private workspace.</p></article>
      </div>
    </section>

    <footer className="border-t border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-5 text-[11px] text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:px-8"><span>© 2026 BugScout</span><span>Language support: JavaScript, TypeScript, Python, SQL, HTML, CSS</span></div>
    </footer>
  </main>;
}
