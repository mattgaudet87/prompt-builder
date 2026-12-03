import { OPTIONS } from "./assemble";
import type { BuilderState, EditType, Mode, OptionGroup, Section } from "./types";

export function defaultFields(type: EditType | undefined): Record<string, string | string[]> {
  const out: Record<string, string | string[]> = {};
  if (!type) return out;
  for (const [k, f] of Object.entries(type.fields)) if (f.default) out[k] = f.default;
  return out;
}

export function emptyState(mode: Mode): BuilderState {
  if (mode === "create") return { mode, selections: {}, custom: {} };
  return {
    mode,
    selections: {},
    custom: {},
    editType: undefined,
    fields: {},
    preserve: [...OPTIONS.edit.preserve.defaultOn],
  };
}

/** Click on a chip in a create-mode group. */
export function pickOption(state: BuilderState, section: Section, group: OptionGroup, option: string): BuilderState {
  const current = state.selections[group.id] ?? [];
  const selected = current.includes(option);
  const selections = { ...state.selections };

  if (group.multi) {
    if (selected) selections[group.id] = current.filter((o) => o !== option);
    else if (!group.max || current.length < group.max) selections[group.id] = [...current, option];
  } else {
    selections[group.id] = selected ? [] : [option];
  }
  if (!selected && section.oneAcrossGroups) {
    for (const g of section.groups) if (g.id !== group.id) selections[g.id] = [];
  }
  return { ...state, selections };
}

/** Find a group by id, or all groups of a section, for edit-mode pickFrom. */
export function pickFromGroups(id: string): { label: string; options: string[] }[] {
  for (const s of OPTIONS.create.sections) {
    const g = s.groups.find((x) => x.id === id);
    if (g) return [{ label: g.label, options: g.options }];
  }
  const sec = OPTIONS.create.sections.find((s) => s.id === id);
  return sec ? sec.groups.map((g) => ({ label: g.label, options: g.options })) : [];
}
