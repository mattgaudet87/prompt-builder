import Link from "next/link";
import PromptGrid from "@/components/PromptGrid";
import { listPrompts } from "@/lib/db";

export const dynamic = "force-dynamic";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "create", label: "Create" },
  { id: "edit", label: "Edit" },
];

export default async function SavedPage({ searchParams }: { searchParams: Promise<{ mode?: string }> }) {
  const m = (await searchParams).mode;
  const mode = m === "create" || m === "edit" ? m : "all";
  const prompts = await listPrompts({ source: "user", mode: mode === "all" ? undefined : mode });
  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <h1 className="mb-6 text-3xl font-semibold">⭐️ My Saved Prompts</h1>
      <div className="mb-8 flex gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.id}
            href={f.id === "all" ? "/saved" : `/saved?mode=${f.id}`}
            className={`rounded-full border px-4 py-1.5 text-sm transition ${
              mode === f.id ? "border-gold bg-gold text-bg" : "border-border text-muted hover:border-gold-dim hover:text-ink"
            }`}
          >
            {f.label}
          </Link>
        ))}
      </div>
      <PromptGrid prompts={prompts} showMode empty="No saved prompts yet. Build one in Custom and hit Save." />
    </main>
  );
}
