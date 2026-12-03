import Link from "next/link";
import { notFound } from "next/navigation";
import PromptGrid from "@/components/PromptGrid";
import { listPrompts } from "@/lib/db";

export const dynamic = "force-dynamic";

const TABS = [
  { id: "foryou", label: "💎 For you" },
  { id: "saved", label: "⭐️ My saved" },
  { id: "custom", label: "⚙️ Custom" },
];

export default async function ModePage({
  params,
  searchParams,
}: {
  params: Promise<{ mode: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { mode } = await params;
  if (mode !== "create" && mode !== "edit") notFound();
  const requested = (await searchParams).tab;
  const tab = TABS.find((t) => t.id === requested)?.id ?? "foryou";
  const title = mode === "create" ? "Create something new" : "Edit an existing image";

  const prompts = tab === "foryou" ? await listPrompts({ mode, source: "preset" }) : tab === "saved" ? await listPrompts({ mode, source: "user" }) : [];

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <Link href="/image" className="text-sm text-muted hover:text-gold">← Image Generation</Link>
      <h1 className="mb-6 mt-3 text-3xl font-semibold">{title}</h1>
      <div className="mb-8 flex gap-1 border-b border-border">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/image/${mode}?tab=${t.id}`}
            className={`-mb-px border-b-2 px-5 py-2.5 text-sm transition ${
              tab === t.id ? "border-gold text-gold" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>
      {tab === "foryou" && <PromptGrid prompts={prompts} empty="No pre-made prompts for this mode yet." />}
      {tab === "saved" && (
        <PromptGrid prompts={prompts} empty="No saved prompts yet. Build one in Custom and hit Save." />
      )}
      {tab === "custom" && (
        <div className="flex flex-col items-center rounded-xl border border-border bg-surface px-6 py-20 text-center">
          <p className="mb-6 max-w-md text-muted">
            {mode === "create"
              ? "Click through subject, style, lighting and more. The prompt writes itself as you go."
              : "Pick the kind of edit, fill in what it needs, and tick what must stay the same."}
          </p>
          <Link href={`/image/${mode}/build`} className="rounded-lg bg-gold px-8 py-3 text-lg font-medium text-bg transition hover:brightness-110">
            Start building
          </Link>
        </div>
      )}
    </main>
  );
}
