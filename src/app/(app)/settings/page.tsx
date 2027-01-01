import { auth, currentUser } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import SettingsClient from "@/components/Settings/SettingsClient";

export default async function SettingsPage() {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }

  const user = await currentUser();
  const email =
    user?.primaryEmailAddress?.emailAddress ??
    user?.emailAddresses[0]?.emailAddress ??
    "";

  return (
    <section className="mx-auto max-w-3xl">
      <div className="border-b border-line pb-5">
        <p className="font-mono text-[11px] uppercase tracking-wide text-muted">
          Workspace / Account
        </p>
        <h1 className="mt-2 text-xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted">Account and review preferences.</p>
      </div>
      <div className="mt-6">
        <SettingsClient email={email} />
      </div>
    </section>
  );
}