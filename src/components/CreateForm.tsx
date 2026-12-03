"use client";

import { useState } from "react";
import { OPTIONS, isGroupVisible, isSectionVisible } from "@/lib/assemble";
import { pickOption } from "@/lib/state";
import type { BuilderState, OptionGroup, Section } from "@/lib/types";
import Chip from "./Chip";

function GroupChips({
  section,
  group,
  state,
  onChange,
}: {
  section: Section;
  group: OptionGroup;
  state: BuilderState;
  onChange: (s: BuilderState) => void;
}) {
  const [filter, setFilter] = useState("");
  const current = state.selections[group.id] ?? [];
  const atMax = group.multi && !!group.max && current.length >= group.max;
  const options = filter ? group.options.filter((o) => o.toLowerCase().includes(filter.toLowerCase())) : group.options;
  return (
    <div className="mb-5 last:mb-0">
      <div className="mb-2 flex items-center gap-3">
        <span className="text-xs font-medium uppercase tracking-wider text-muted">
          {group.label}
          {group.multi && group.max ? <span className="ml-1 normal-case tracking-normal text-muted/60">(up to {group.max})</span> : null}
        </span>
        {group.options.length > 20 && (
          <input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={`Filter ${group.options.length} options…`}
            className="w-52 rounded-md border border-border bg-bg px-2.5 py-1 text-xs placeholder:text-muted/60 focus:border-gold focus:outline-none"
          />
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <Chip
            key={o}
            label={o}
            selected={current.includes(o)}
            disabled={atMax && !current.includes(o)}
            onClick={() => onChange(pickOption(state, section, group, o))}
          />
        ))}
        {!options.length && <span className="text-sm text-muted">No matches</span>}
      </div>
    </div>
  );
}

function summary(section: Section, state: BuilderState): string {
  const bits: string[] = [];
  for (const g of section.groups) {
    if (!isGroupVisible(section, g, state)) continue;
    bits.push(...(state.selections[g.id] ?? []));
  }
  const c = state.custom[section.id]?.trim();
  if (c) bits.push(`“${c}”`);
  return bits.join(" · ");
}

function countPicks(section: Section, state: BuilderState): number {
  let n = 0;
  for (const g of section.groups) if (isGroupVisible(section, g, state)) n += (state.selections[g.id] ?? []).length;
  if (state.custom[section.id]?.trim()) n += 1;
  return n;
}

function SectionCard({
  section,
  state,
  onChange,
  open,
  onToggle,
}: {
  section: Section;
  state: BuilderState;
  onChange: (s: BuilderState) => void;
  open: boolean;
  onToggle: () => void;
}) {
  const groups = section.groups.filter((g) => isGroupVisible(section, g, state));
  const main = groups.filter((g) => !g.more);
  const more = groups.filter((g) => g.more);
  const moreHasPicks = more.some((g) => (state.selections[g.id] ?? []).length > 0);
  const [showMore, setShowMore] = useState(moreHasPicks);
  const n = countPicks(section, state);
  const sum = summary(section, state);

  return (
    <section className="rounded-xl border border-border bg-surface">
      <button onClick={onToggle} className="flex w-full items-center gap-3 px-5 py-4 text-left" aria-expanded={open}>
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-border text-xs text-muted">
          {section.order}
        </span>
        <span className="font-medium">{section.label}</span>
        {section.required && <span className="text-xs text-gold">required</span>}
        {n > 0 && <span className="rounded-full bg-gold/15 px-2 py-0.5 text-xs text-gold">{n}</span>}
        {!open && sum && <span className="min-w-0 flex-1 truncate text-sm text-muted">{sum}</span>}
        <span className={`ml-auto text-muted transition ${open ? "rotate-180" : ""}`}>▾</span>
      </button>
      {open && (
        <div className="border-t border-border px-5 py-5">
          {main.map((g) => (
            <GroupChips key={g.id} section={section} group={g} state={state} onChange={onChange} />
          ))}
          {more.length > 0 && (
            <>
              <button
                onClick={() => setShowMore((v) => !v)}
                className="mb-4 mt-1 text-sm text-gold hover:underline"
              >
                {showMore ? "− Fewer options" : `+ More options (${more.length})`}
              </button>
              {showMore && more.map((g) => <GroupChips key={g.id} section={section} group={g} state={state} onChange={onChange} />)}
            </>
          )}
          <label className="mt-2 block">
            <span className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-muted">{section.customLabel}</span>
            <input
              value={state.custom[section.id] ?? ""}
              onChange={(e) => onChange({ ...state, custom: { ...state.custom, [section.id]: e.target.value } })}
              placeholder={section.customPlaceholder}
              className="w-full rounded-lg border border-border bg-bg px-3.5 py-2.5 text-sm placeholder:text-muted/50 focus:border-gold focus:outline-none"
            />
          </label>
        </div>
      )}
    </section>
  );
}

export default function CreateForm({ state, onChange }: { state: BuilderState; onChange: (s: BuilderState) => void }) {
  const [openIds, setOpenIds] = useState<Set<string>>(new Set(["subject"]));
  const toggle = (id: string) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const sections = [...OPTIONS.create.sections].sort((a, b) => a.order - b.order).filter((s) => isSectionVisible(s, state));
  return (
    <div className="space-y-3">
      {sections.map((s) => (
        <SectionCard key={s.id} section={s} state={state} onChange={onChange} open={openIds.has(s.id)} onToggle={() => toggle(s.id)} />
      ))}
    </div>
  );
}
