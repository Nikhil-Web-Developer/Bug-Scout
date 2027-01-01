"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/review", label: "New Review", mark: "+" },
  { href: "/history", label: "History", mark: ">" },
  { href: "/settings", label: "Settings", mark: "=" },
];

export function Navigation() {
  const pathname = usePathname();

  return (
    <nav aria-label="Main navigation" className="flex gap-1 md:flex-col">
      {items.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex h-9 items-center gap-2.5 border-l-2 px-2.5 text-[13px] transition-colors focus-visible:outline-offset-2 ${
              active
                ? "border-emerald-700 bg-zinc-100 font-medium text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
                : "border-transparent text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            }`}
          >
            <span
              className="w-4 text-center font-mono text-sm text-zinc-500 dark:text-zinc-400"
              aria-hidden="true"
            >
              {item.mark}
            </span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}