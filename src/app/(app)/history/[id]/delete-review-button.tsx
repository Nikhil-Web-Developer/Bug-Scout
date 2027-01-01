"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function DeleteReviewButton({ id }: { id: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function remove() {
    if (!window.confirm("Delete this saved review?")) return;
    setBusy(true);
    try {
      const response = await fetch(`/api/reviews/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Delete failed");
      router.push("/history");
      router.refresh();
    } catch {
      window.alert("Could not delete this review. Please try again.");
      setBusy(false);
    }
  }
  return <button type="button" onClick={(event) => { event.stopPropagation(); void remove(); }} disabled={busy} className="h-8 shrink-0 border border-red-200 px-3 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50">{busy ? "Deleting..." : "Delete review"}</button>;
}
