"use client";

import { useState } from "react";
import { OPTIONS } from "@/lib/assemble";
import { defaultFields, pickFromGroups } from "@/lib/state";
import type { BuilderState, EditField } from "@/lib/types";
import Chip from "./Chip";

const inputCls =
  "w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm placeholder:text-muted/50 focus:border-gold focus:outline-none";

function FieldBlock({
  fkey,
  field,
  value,
  onSet,
}: {
  fkey: string;
  field: EditField;
  value: string | string[] | undefined;
  onSet: (v: string | string[]) => void;
}) {
  const [filter, setFilter] = useState("");
  const groups = field.pickFrom ? pickFromGroups(field.pickFrom) : [];
  const str = Array.isArray(value) ? value.join(", ") : value ?? "";

  return (
    <div className="mb-6">
      <div className="mb-2 text-xs font-medium uppercase tracking-wider text-muted">{field.label}</div>

      {field.options && (
        <div className="flex flex-wrap gap-2">
          {field.options.map((o) => {
            const arr = Array.isArray(value) ? value : value ? [value] : [];
            const sel = arr.includes(o);
            return (
              <Chip
                key={o}
                label={o}
                selected={sel}
                onClick={() => {
                  if (field.multi) onSet(sel ? arr.filter((x) => x !== o) : [...arr, o]);
                  else onSet(sel ? "" : o);
                }}
              />
            );
          })}
        </div>
      )}

      {groups.length > 0 && (
        <div className="mb-3 space-y-3">
          {groups.map((g) => {
            const big = g.options.length > 20;
            const opts = big && filter ? g.options.filter((o) => o.toLowerCase().includes(filter.toLowerCase())) : g.options;
            return (
              <div key={g.label}>
                <div className="mb-1.5 flex items-center gap-3 text-xs text-muted/70">
                  {groups.length > 1 && <span>{g.label}</span>}
                  {big && (
                    <input
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                      placeholder={`Filter ${g.options.length} options…`}
                      className="w-52 rounded-md border border-border bg-bg px-2.5 py-1 text-xs placeholder:text-muted/60 focus:border-gold focus:outline-none"
                    />
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {opts.map((o) => (
                    <Chip key={o} label={o} selected={str === o} onClick={() => onSet(str === o ? "" : o)} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {!field.options && (
        <input
          aria-label={field.label}
          value={str}
          onChange={(e) => onSet(e.target.value)}
          placeholder={groups.length ? "…or type your own" : field.placeholder}
          className={inputCls}
          name={fkey}
        />
      )}
    </div>
  );
}

export default function EditForm({ state, onChange }: { state: BuilderState; onChange: (s: BuilderState) => void }) {
  const [extra, setExtra] = useState("");
  const type = OPTIONS.edit.editTypes.find((t) => t.id === state.editType);
  const fields = state.fields ?? {};
  const preserve = state.preserve ?? [];
  const presetOptions = OPTIONS.edit.preserve.options;
  const preserveItems = [...presetOptions, ...preserve.filter((p) => !presetOptions.includes(p))];

  function chooseType(id: string) {
    const t = OPTIONS.edit.editTypes.find((x) => x.id === id);
    onChange({ ...state, editType: t?.id === state.editType ? undefined : id, fields: t?.id === state.editType ? {} : defaultFields(t) });
  }
  function setField(k: string, v: string | string[]) {
    onChange({ ...state, fields: { ...fields, [k]: v } });
  }
  function togglePreserve(item: string) {
    onChange({ ...state, preserve: preserve.includes(item) ? preserve.filter((p) => p !== item) : [...preserve, item] });
  }
  function addExtra() {
    const t = extra.trim();
    if (!t) return;
    if (!preserve.includes(t)) onChange({ ...state, preserve: [...preserve, t] });
    setExtra("");
  }

  return (
    <div className="space-y-3">
      <section className="rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-3 font-medium">What do you want to do?</h2>
        <div className="flex flex-wrap gap-2">
          {OPTIONS.edit.editTypes.map((t) => (
            <Chip key={t.id} label={t.label} selected={state.editType === t.id} onClick={() => chooseType(t.id)} />
          ))}
        </div>
        <p className="mt-3 text-sm text-muted">One change per prompt works best. Run it, then come back for the next edit.</p>
      </section>

      {type && (
        <section className="rounded-xl border border-border bg-surface p-5">
          <h2 className="mb-4 font-medium">{type.label}</h2>
          {Object.entries(type.fields).map(([k, f]) => (
            <FieldBlock key={`${type.id}-${k}`} fkey={k} field={f} value={fields[k]} onSet={(v) => setField(k, v)} />
          ))}
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">Integration (how it should blend in)</span>
            <input
              value={(fields.integration as string | undefined) ?? type.integrationDefault}
              onChange={(e) => {
                const v = e.target.value;
                const next = { ...fields };
                if (v === type.integrationDefault) delete next.integration;
                else next.integration = v;
                onChange({ ...state, fields: next });
              }}
              className={inputCls}
            />
          </label>
        </section>
      )}

      <section className="rounded-xl border border-border bg-surface p-5">
        <h2 className="mb-1 font-medium">Keep the same</h2>
        <p className="mb-4 text-sm text-muted">Ticked items are protected from the edit.</p>
        <div className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
          {preserveItems.map((item) => (
            <label key={item} className="flex cursor-pointer items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={preserve.includes(item)}
                onChange={() => togglePreserve(item)}
                className="h-4 w-4 accent-[#c9a84c]"
              />
              {item}
            </label>
          ))}
        </div>
        <div className="mt-4 flex gap-2">
          <input
            value={extra}
            onChange={(e) => setExtra(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addExtra()}
            placeholder="Something else to keep, e.g. the logo on the shirt"
            className={inputCls}
          />
          <button onClick={addExtra} className="shrink-0 rounded-lg border border-border px-4 text-sm hover:border-gold hover:text-gold">
            Add
          </button>
        </div>
      </section>
    </div>
  );
}
