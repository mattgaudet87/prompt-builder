"use client";

import { useEffect, useRef, useState } from "react";

export default function SaveModal({
  initialName,
  canUpdate,
  saving,
  onSave,
  onClose,
}: {
  initialName: string;
  canUpdate: boolean;
  saving: boolean;
  onSave: (name: string, asNew: boolean) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(initialName);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    ref.current?.select();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  const ok = name.trim().length > 0 && !saving;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onMouseDown={onClose}>
      <div className="w-full max-w-md rounded-xl border border-border bg-surface p-6" onMouseDown={(e) => e.stopPropagation()}>
        <h2 className="mb-4 text-lg font-medium">Save prompt</h2>
        <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">Name</label>
        <input
          ref={ref}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && ok && onSave(name.trim(), !canUpdate)}
          className="mb-5 w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
        />
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="rounded-md px-4 py-2 text-sm text-muted hover:text-ink">Cancel</button>
          {canUpdate && (
            <button
              disabled={!ok}
              onClick={() => onSave(name.trim(), false)}
              className="rounded-md border border-gold px-4 py-2 text-sm text-gold hover:bg-gold/10 disabled:opacity-40"
            >
              Update this prompt
            </button>
          )}
          <button
            disabled={!ok}
            onClick={() => onSave(name.trim(), true)}
            className="rounded-md bg-gold px-4 py-2 text-sm font-medium text-bg hover:brightness-110 disabled:opacity-40"
          >
            Save as new
          </button>
        </div>
      </div>
    </div>
  );
}
