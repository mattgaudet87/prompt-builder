export type ShowWhen = { group: string; in: string[] };

export interface OptionGroup {
  id: string;
  label: string;
  multi: boolean;
  more: boolean;
  max?: number;
  options: string[];
  showWhen?: ShowWhen;
}

export interface Section {
  id: string;
  label: string;
  order: number;
  required?: boolean;
  oneAcrossGroups?: boolean;
  customLabel: string;
  customPlaceholder: string;
  showWhen?: ShowWhen;
  groups: OptionGroup[];
}

export interface EditField {
  label: string;
  placeholder?: string;
  default?: string;
  options?: string[];
  multi?: boolean;
  pickFrom?: string;
}

export interface EditType {
  id: string;
  label: string;
  fields: Record<string, EditField>;
  integrationDefault: string;
}

export interface PresetDef {
  name: string;
  mode: "create" | "edit";
  selections?: Record<string, string[]>;
  custom?: Record<string, string>;
  editType?: string;
  fields?: Record<string, string | string[]>;
  preserve?: string[];
}

export interface ImageOptions {
  version: number;
  source: string;
  create: { starter: string; sections: Section[] };
  edit: {
    editTypes: EditType[];
    preserve: { options: string[]; defaultOn: string[] };
  };
  presets: PresetDef[];
}

export type Mode = "create" | "edit";

export interface BuilderState {
  mode: Mode;
  selections: Record<string, string[]>;
  custom: Record<string, string>;
  editType?: string;
  fields?: Record<string, string | string[]>;
  preserve?: string[];
}

export interface PromptRecord {
  id: number;
  name: string;
  category: "image";
  mode: Mode;
  source: "preset" | "user";
  state_json: string;
  prompt_text: string;
  favorite: 0 | 1;
  created_at: string;
  updated_at: string;
}
