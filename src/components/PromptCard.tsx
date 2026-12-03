"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { PromptRecord } from "@/lib/types";

export default function PromptCard({ prompt, showMode }: { prompt: PromptRecord; showMode?: boolean }) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [menu, setMenu] = useState(false);
  const [busy, setBusy] = useState(false);
  const isUser = prompt.source === "user";

  async function copy() {
    await navigator.clipboard.writeText(prompt.prompt_text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }
  async function call(url: string, init: RequestInit) {
    setBusy(true);
    try {
      await fetch(url, { ...init, headers: { "content-type": "application/json" } });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }
  const favorite = () => call(`/api/prompts/${prompt.id}`, { method: "PATCH", body: JSON.stringify({ favorite: !prompt.favorite }) });
  function rename() {
    setMenu(false);
    const name = window.prompt("Rename prompt", prompt.name)?.trim();
    if (name && name !== prompt.name) call(`/api/prompts/${prompt.id}`, { method: "PATCH", body: JSON.stringify({ name }) });
  }
  function duplicate() {
    setMenu(false);
    call("/api/prompts", {
      method: "POST",
      body: JSON.stringify({
        name: `${prompt.name} (copy)`,
        mode: prompt.mode,
        state: JSON.parse(prompt.state_json),
        prompt_text: prompt.prompt_text,
      }),
    });
  }
  function remove() {
    setMenu(false);
    if (window.confirm(`Delete "${prompt.name}"? This can't be undone.`)) call(`/api/prompts/${prompt.id}`, { method: "DELETE" });
  }

  const preview = prompt.prompt_text.length > 120 ? prompt.prompt_text.slice(0, 120).trimEnd() + "…" : prompt.prompt_text;

  return (
    <div className={`relative flex flex-col rounded-xl border border-border bg-surface p-5 transition hover:border-gold-dim ${busy ? "opacity-60" : ""}`}>
      <div className="mb-2 flex items-start justify-between gap-3">
        <div>
          <h3 className="font-medium leading-snug">{prompt.name}</h3>
          {showMode && (
            <span className="mt-1 inline-block rounded-full border border-border px-2 py-0.5 text-[11px] uppercase tracking-wide text-muted">
              {prompt.mode}
            </span>
          )}
        </div>
        {isUser && (
          <div className="flex shrink-0 items-center gap-1">
            <button
              onClick={favorite}
              aria-label={prompt.favorite ? "Remove favorite" : "Favorite"}
              className={`rounded p-1 text-lg leading-none transition hover:scale-110 ${prompt.favorite ? "text-gold" : "text-muted/50 hover:text-gold"}`}
            >
              {prompt.favorite ? "★" : "☆"}
            </button>
            <div className="relative">
              <button onClick={() => setMenu((m) => !m)} aria-label="More actions" className="rounded px-1.5 py-1 text-muted hover:bg-bg hover:text-ink">
                ⋯
              </button>
              {menu && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenu(false)} />
                  <div className="absolute right-0 z-20 mt-1 w-36 overflow-hidden rounded-lg border border-border bg-bg py-1 text-sm shadow-xl">
                    <button onClick={rename} className="block w-full px-3 py-1.5 text-left hover:bg-surface">Rename</button>
                    <button onClick={duplicate} className="block w-full px-3 py-1.5 text-left hover:bg-surface">Duplicate</button>
                    <button onClick={remove} className="block w-full px-3 py-1.5 text-left text-red-400 hover:bg-surface">Delete</button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
      <p className="mb-4 flex-1 text-sm leading-relaxed text-muted">{preview}</p>
      <div className="flex gap-2">
        <Link
          href={`/image/${prompt.mode}/build?id=${prompt.id}`}
          className="rounded-md bg-gold px-4 py-1.5 text-sm font-medium text-bg transition hover:brightness-110"
        >
          Open
        </Link>
        <button onClick={copy} className="min-w-[78px] rounded-md border border-border px-4 py-1.5 text-sm transition hover:border-gold hover:text-gold">
          {copied ? "Copied!" : "Copy"}
        </button>
      </div>
    </div>
  );
}
