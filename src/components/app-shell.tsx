import Link from "next/link";
import { Show, SignInButton } from "@clerk/nextjs";
import { Navigation } from "@/components/navigation";
import { WorkspaceAccount } from "@/components/workspace-account";

export function AppShell({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-background text-foreground dark:bg-zinc-950 dark:text-zinc-100">
      <header className="h-14 border-b border-line bg-surface dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-6">
          <Link
            href="/review"
            className="flex items-center gap-2.5"
            aria-label="BugScout review workspace"
          >
            <span className="grid size-8 place-items-center border border-zinc-300 bg-white text-xs font-semibold tracking-tight dark:border-zinc-700 dark:bg-zinc-800">
              B
            </span>
            <span className="text-[14px] font-semibold tracking-tight">
              BugScout
            </span>
          </Link>
          <div className="hidden font-mono text-[10px] tracking-[0.12em] text-muted sm:block">
            CODE REVIEW WORKSPACE
          </div>
          <div className="flex items-center gap-3">
            <Show when="signed-out">
              <SignInButton mode="modal">
                <button className="h-8 border border-line px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800">
                  Sign in
                </button>
              </SignInButton>
            </Show>
            <Show when="signed-in">
              <WorkspaceAccount />
            </Show>
          </div>
        </div>
      </header>
      <div className="mx-auto grid min-h-[calc(100vh-3.5rem)] max-w-7xl grid-cols-1 md:grid-cols-[208px_minmax(0,1fr)]">
        <aside className="border-b border-line bg-surface px-3 py-4 dark:border-zinc-800 dark:bg-zinc-900 md:border-b-0 md:border-r md:px-3 md:py-6">
          <Navigation />
        </aside>
        <main className="min-w-0 px-5 py-7 sm:px-7 md:px-10 md:py-9">
          {children}
        </main>
      </div>
    </div>
  );
}