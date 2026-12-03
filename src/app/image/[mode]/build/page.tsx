import { notFound } from "next/navigation";
import Builder, { type InitialPrompt } from "@/components/Builder";
import { getPrompt } from "@/lib/db";
import { emptyState } from "@/lib/state";
import type { BuilderState } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function BuildPage({
  params,
  searchParams,
}: {
  params: Promise<{ mode: string }>;
  searchParams: Promise<{ id?: string }>;
}) {
  const { mode } = await params;
  if (mode !== "create" && mode !== "edit") notFound();
  const id = Number((await searchParams).id);
  const rec = Number.isInteger(id) && id > 0 ? await getPrompt(id) : undefined;

  let initial: InitialPrompt | undefined;
  if (rec && rec.mode === mode) {
    const base = emptyState(mode);
    const state: BuilderState = { ...base, ...JSON.parse(rec.state_json) };
    initial = { id: rec.id, name: rec.name, source: rec.source, state, promptText: rec.prompt_text };
  }
  return <Builder key={initial?.id ?? "new"} mode={mode} initial={initial} />;
}
