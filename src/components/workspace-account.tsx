"use client";

import { UserButton, useUser } from "@clerk/nextjs";

export function WorkspaceAccount() {
  const { isLoaded, user } = useUser();
  const name = user?.firstName || user?.fullName || user?.primaryEmailAddress?.emailAddress.split("@")[0] || "Account";

  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="hidden max-w-40 truncate text-xs font-medium text-zinc-700 sm:block" title={isLoaded ? name : undefined}>
        {isLoaded ? name : <span className="inline-block h-3 w-20 bg-zinc-100" aria-hidden="true" />}
      </span>
      <UserButton appearance={{ elements: { avatarBox: "size-7" } }} />
    </div>
  );
}
