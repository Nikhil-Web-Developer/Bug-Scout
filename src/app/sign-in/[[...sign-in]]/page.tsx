import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { SignIn } from "@clerk/nextjs";
import Link from "next/link";

export default async function SignInPage() {
  const { userId } = await auth();
  if (userId) {
    redirect("/review");
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-[#FAFAFA] px-4 py-12">
      <div className="mb-6 flex flex-col items-center text-center">
        <Link href="/" className="flex items-center gap-2 text-zinc-900">
          <span className="flex h-7 w-7 items-center justify-center rounded border border-zinc-200 bg-white font-mono text-xs font-bold shadow-xs">
            B
          </span>
          <span className="text-sm font-semibold tracking-tight">BugScout</span>
        </Link>
        <p className="mt-2 text-xs text-zinc-500">
          Sign in to access your review workspace and history.
        </p>
      </div>
      <SignIn
        routing="path"
        path="/sign-in"
        signUpUrl="/sign-up"
        fallbackRedirectUrl="/review"
      />
    </main>
  );
}