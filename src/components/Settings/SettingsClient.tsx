"use client";

import { useEffect, useState } from "react";
import { useClerk } from "@clerk/nextjs";

type ThemeMode = "light" | "dark" | "system";
type ReviewDefaults = {
  defaultLanguage: string;
  reviewFocus: "balanced" | "bugs" | "security" | "performance";
  autoSaveHistory: boolean;
  includeFixSnippets: boolean;
};

const DEFAULT_PREFS: ReviewDefaults = {
  defaultLanguage: "typescript",
  reviewFocus: "balanced",
  autoSaveHistory: true,
  includeFixSnippets: true,
};

function applyTheme(mode: ThemeMode) {
  const root = document.documentElement;
  if (mode === "dark") {
    root.classList.add("dark");
  } else if (mode === "light") {
    root.classList.remove("dark");
  } else {
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    root.classList.toggle("dark", prefersDark);
  }
}

export default function SettingsClient({ email }: { email: string }) {
  const { openUserProfile, signOut } = useClerk();
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [prefs, setPrefs] = useState<ReviewDefaults>(DEFAULT_PREFS);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const savedTheme = (localStorage.getItem("bugscout-theme") as ThemeMode) || "light";
    setTheme(savedTheme);
    applyTheme(savedTheme);

    const rawPrefs = localStorage.getItem("bugscout-review-defaults");
    if (rawPrefs) {
      try {
        setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(rawPrefs) });
      } catch {
        setPrefs(DEFAULT_PREFS);
      }
    }
  }, []);

  const handleThemeChange = (nextTheme: ThemeMode) => {
    setTheme(nextTheme);
    localStorage.setItem("bugscout-theme", nextTheme);
    applyTheme(nextTheme);
  };

  const handleSavePrefs = () => {
    localStorage.setItem("bugscout-review-defaults", JSON.stringify(prefs));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* 1. Account Card */}
      <section className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Account</h2>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
              Signed in as <span className="font-mono text-zinc-800 dark:text-zinc-200">{email}</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openUserProfile()}
              className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
            >
              Manage account
            </button>
            <button
              type="button"
              onClick={() => signOut({ redirectUrl: "/" })}
              className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-900/50"
            >
              Sign out
            </button>
          </div>
        </div>
      </section>

      {/* 2. Appearance Card (Dark / Light Mode) */}
      <section className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Appearance</h2>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Choose how BugScout looks on your device.
        </p>

        <div className="mt-4 grid grid-cols-3 gap-2 max-w-sm">
          {(["light", "dark", "system"] as ThemeMode[]).map((mode) => {
            const active = theme === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => handleThemeChange(mode)}
                className={`rounded-md border px-3 py-2 text-xs font-medium capitalize transition ${
                  active
                    ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                    : "border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                }`}
              >
                {mode}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Review Defaults Card */}
      <section className="rounded-lg border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
        <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Review defaults</h2>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Pre-selected options whenever you start a new code review.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Default language
            </label>
            <select
              value={prefs.defaultLanguage}
              onChange={(e) => setPrefs({ ...prefs, defaultLanguage: e.target.value })}
              className="mt-1.5 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            >
              <option value="typescript">TypeScript</option>
              <option value="javascript">JavaScript</option>
              <option value="python">Python</option>
              <option value="sql">SQL</option>
              <option value="cpp">C++</option>
              <option value="java">Java</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-700 dark:text-zinc-300">
              Analysis focus
            </label>
            <select
              value={prefs.reviewFocus}
              onChange={(e) =>
                setPrefs({
                  ...prefs,
                  reviewFocus: e.target.value as ReviewDefaults["reviewFocus"],
                })
              }
              className="mt-1.5 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
            >
              <option value="balanced">Balanced (All checks)</option>
              <option value="bugs">Logic & Runtime Bugs</option>
              <option value="security">Security Vulnerabilities</option>
              <option value="performance">Performance & Complexity</option>
            </select>
          </div>
        </div>

        <div className="mt-4 space-y-3 border-t border-zinc-100 pt-4 dark:border-zinc-800">
          <label className="flex cursor-pointer items-center justify-between gap-4">
            <span className="text-xs text-zinc-700 dark:text-zinc-300">
              Auto-save every review to History
            </span>
            <input
              type="checkbox"
              checked={prefs.autoSaveHistory}
              onChange={(e) => setPrefs({ ...prefs, autoSaveHistory: e.target.checked })}
              className="h-4 w-4 accent-zinc-900 dark:accent-zinc-100"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4">
            <span className="text-xs text-zinc-700 dark:text-zinc-300">
              Include suggested code fix snippets
            </span>
            <input
              type="checkbox"
              checked={prefs.includeFixSnippets}
              onChange={(e) => setPrefs({ ...prefs, includeFixSnippets: e.target.checked })}
              className="h-4 w-4 accent-zinc-900 dark:accent-zinc-100"
            />
          </label>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <button
            type="button"
            onClick={handleSavePrefs}
            className="rounded-md bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            Save preferences
          </button>
          {saved && (
            <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              Saved!
            </span>
          )}
        </div>
      </section>
    </div>
  );
}