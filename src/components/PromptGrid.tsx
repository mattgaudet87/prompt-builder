import type { PromptRecord } from "@/lib/types";
import PromptCard from "./PromptCard";

export default function PromptGrid({ prompts, empty, showMode }: { prompts: PromptRecord[]; empty: string; showMode?: boolean }) {
  if (!prompts.length) {
    return <div className="rounded-xl border border-dashed border-border px-6 py-16 text-center text-muted">{empty}</div>;
  }
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {prompts.map((p) => (
        <PromptCard key={p.id} prompt={p} showMode={showMode} />
      ))}
    </div>
  );
}
