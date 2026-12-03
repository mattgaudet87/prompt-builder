"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { assemble } from "@/lib/assemble";
import { emptyState } from "@/lib/state";
import type { BuilderState, Mode } from "@/lib/types";
import CreateForm from "./CreateForm";
import EditForm from "./EditForm";
import SaveModal from "./SaveModal";

export interface InitialPrompt {
  id: number;
  name: string;
  source: "preset" | "user";
  state: BuilderState;
  promptText: string;
}

export default function Builder({ mode, initial }: { mode: Mode; initial?: InitialPrompt }) {
  const startState = useMemo(() => initial?.state ?? emptyState(mode), [initial, mode]);
  const startManual = initial && initial.promptText && initial.promptText !== assemble(initial.state) ? initial.promptText : null;

  const [state, setStateRaw] = useState<BuilderState>(startState);
  const [manual, setManual] = useState<string | null>(startManual);
  const [record, setRecord] = useState(initial ? { id: initial.id, name: initial.name, source: initial.source } : null);
  const [baseline, setBaseline] = useState(() => JSON.stringify({ s: startState, m: startManual }));
  const [toast, setToast] = useState<string | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const assembled = useMemo(() => assemble(state), [state]);
  const text = manual ?? assembled;
  const editingText = manual !== null;
  const dirty = JSON.stringify({ s: state, m: manual }) !== baseline;

  const setState = useCallback((s: BuilderState) => {
    setStateRaw(s);
    setManual(null); // changing any option leaves edit-text mode
  }, []);

  const flash = useCallback((msg: string) => {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2000);
  }, []);

  const copy = useCallback(async () => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    flash("Copied!");
  }, [text, flash]);

  // Cmd/Ctrl+Enter copies.
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        copy();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [copy]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!dirty) return;
    const beforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("a");
      if (!a || !a.href || a.target === "_blank") return;
      if (new URL(a.href).pathname === window.location.pathname) return;
      if (!window.confirm("Leave without saving?")) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  async function save(name: string, asNew: boolean) {
    setSaving(true);
    try {
      const body = JSON.stringify({ name, mode, state, prompt_text: text });
      const headers = { "content-type": "application/json" };
      const update = !asNew && record?.source === "user";
      const res = await fetch(update ? `/api/prompts/${record!.id}` : "/api/prompts", {
        method: update ? "PATCH" : "POST",
        headers,
        body,
      });
      if (!res.ok) throw new Error("Save failed");
      const saved = await res.json();
      setRecord({ id: saved.id, name: saved.name, source: "user" });
      setBaseline(JSON.stringify({ s: state, m: manual }));
      setSaveOpen(false);
      window.history.replaceState(null, "", `?id=${saved.id}`);
      flash("Saved");
    } catch {
      flash("Couldn't save. Try again.");
    } finally {
      setSaving(false);
    }
  }

  function reset() {
    if (!window.confirm("Clear everything and start over?")) return;
    setStateRaw(emptyState(mode));
    setManual(null);
  }

  const warning =
    mode === "create"
      ? !state.custom.subject?.trim()
        ? "Add a subject description. It's the most important part of the prompt."
        : null
      : !state.editType
        ? "Pick the kind of edit to get started."
        : null;

  return (
    <main className="mx-auto max-w-[1500px] px-6 py-6">
      <div className="mb-5 flex items-baseline gap-3">
        <h1 className="text-2xl font-semibold">{mode === "create" ? "Create builder" : "Edit builder"}</h1>
        {record && <span className="text-sm text-muted">{record.name}{dirty ? " · unsaved changes" : ""}</span>}
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(340px,2fr)]">
        <div>{mode === "create" ? <CreateForm state={state} onChange={setState} /> : <EditForm state={state} onChange={setState} />}</div>

        <aside className="sticky top-20 rounded-xl border border-border bg-surface p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-medium text-gold">Prompt preview</h2>
            <span className="text-xs text-muted">{text.length} characters</span>
          </div>
          {warning && (
            <div className="mb-3 rounded-lg border border-gold/40 bg-gold/10 px-3 py-2 text-sm text-gold">{warning}</div>
          )}
          {editingText ? (
            <textarea
              value={manual ?? ""}
              onChange={(e) => setManual(e.target.value)}
              className="h-72 w-full resize-y rounded-lg border border-gold bg-bg p-3.5 text-sm leading-relaxed focus:outline-none"
            />
          ) : (
            <div className="min-h-40 max-h-[55vh] overflow-y-auto whitespace-pre-wrap rounded-lg border border-border bg-bg p-3.5 text-sm leading-relaxed">
              {text || <span className="text-muted/60">Your prompt will appear here as you click options.</span>}
            </div>
          )}
          <div className="mt-3 flex items-center justify-between text-xs text-muted">
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={editingText}
                onChange={(e) => setManual(e.target.checked ? assembled : null)}
                className="accent-[#c9a84c]"
              />
              Edit text
            </label>
            {editingText && <span>Manual edits are lost if you change options.</span>}
          </div>
          <div className="mt-4 flex gap-2">
            <button onClick={copy} disabled={!text} className="flex-1 rounded-lg bg-gold py-2.5 font-medium text-bg transition hover:brightness-110 disabled:opacity-40">
              Copy <span className="ml-1 text-xs opacity-60">⌘↵</span>
            </button>
            <button onClick={() => setSaveOpen(true)} disabled={!text} className="rounded-lg border border-gold px-5 py-2.5 text-gold transition hover:bg-gold/10 disabled:opacity-40">
              Save
            </button>
            <button onClick={reset} className="rounded-lg border border-border px-4 py-2.5 text-muted transition hover:text-ink">
              Reset
            </button>
          </div>
        </aside>
      </div>

      {saveOpen && (
        <SaveModal
          initialName={record?.name ?? "Untitled image prompt"}
          canUpdate={record?.source === "user"}
          saving={saving}
          onSave={save}
          onClose={() => setSaveOpen(false)}
        />
      )}
      <div
        aria-live="polite"
        className={`pointer-events-none fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-full bg-gold px-5 py-2 text-sm font-medium text-bg shadow-lg transition ${toast ? "opacity-100" : "opacity-0"}`}
      >
        {toast ?? " "}
      </div>
    </main>
  );
}
