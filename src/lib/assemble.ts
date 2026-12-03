// Turns builder state into the final prompt text. Pure functions, no React.
import raw from "@/data/image-options.json";
import type { BuilderState, ImageOptions, OptionGroup, Section, ShowWhen } from "./types";

export const OPTIONS = raw as unknown as ImageOptions;

const STYLE_GROUPS = ["photography", "art", "digital3d", "design"];
const KEEP_CAPS = ["Kodak", "Cinestill", "Victorian", "Rembrandt", "Polaroid", "Dutch"];

/* ---------- visibility helpers ---------- */

/** The id of the style group (photography, art, digital3d, design) that has a pick, if any. */
export function styleGroupOf(state: BuilderState): string | undefined {
  return STYLE_GROUPS.find((g) => (state.selections[g] ?? []).length > 0);
}

export function conditionMet(cond: ShowWhen | undefined, state: BuilderState): boolean {
  if (!cond) return true;
  if (cond.group === "styleGroup") {
    const g = styleGroupOf(state);
    return !!g && cond.in.includes(g);
  }
  return (state.selections[cond.group] ?? []).some((v) => cond.in.includes(v));
}

export function isSectionVisible(section: Section, state: BuilderState): boolean {
  return conditionMet(section.showWhen, state);
}

export function isGroupVisible(section: Section, group: OptionGroup, state: BuilderState): boolean {
  return isSectionVisible(section, state) && conditionMet(group.showWhen, state);
}

/** Picks for a group, ignored when the group (or its section) is hidden. */
function picks(state: BuilderState, groupId: string): string[] {
  for (const s of OPTIONS.create.sections) {
    const g = s.groups.find((x) => x.id === groupId);
    if (g) return isGroupVisible(s, g, state) ? state.selections[groupId] ?? [] : [];
  }
  return [];
}

function sectionVisible(state: BuilderState, sectionId: string): boolean {
  const s = OPTIONS.create.sections.find((x) => x.id === sectionId);
  return !!s && isSectionVisible(s, state);
}

/* ---------- text helpers ---------- */

/** Lowercase the first letter when an option sits mid-sentence, with exceptions. */
export function mid(text: string): string {
  const t = text.trim();
  if (!t) return t;
  if (/^[0-9]/.test(t)) return t;
  const firstWord = t.split(/[\s,(/]/)[0];
  if (/^[A-Z0-9]{2,}$/.test(firstWord) && /[A-Z]/.test(firstWord)) return t; // POV, FX3
  if (KEEP_CAPS.includes(firstWord)) return t;
  return t[0].toLowerCase() + t.slice(1);
}

const clean = (s: string | undefined) => (s ?? "").trim();
const compact = (parts: (string | undefined | false)[]): string[] =>
  parts.filter((p): p is string => !!p && p.trim().length > 0).map((p) => p.trim());

function joinAnd(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return items.slice(0, -1).join(", ") + " and " + items[items.length - 1];
}

/** First piece keeps its case (sentence start is capitalised); later pieces are mid-sentence. */
function sentence(parts: string[]): string {
  const ps = compact(parts);
  if (!ps.length) return "";
  const body = ps.join(", ").replace(/[.\s]+$/, "");
  if (!body) return "";
  return body[0].toUpperCase() + body.slice(1) + ".";
}

const article = (word: string) => (/^[aeiou]/i.test(word.trim()) ? "an" : "a");

/* ---------- create ---------- */

export function assembleCreate(state: BuilderState): string {
  const custom = state.custom ?? {};
  const out: string[] = [];

  // 1. Opening + subject + pose
  const styleGroup = styleGroupOf(state);
  const stylePick = styleGroup ? state.selections[styleGroup][0] : "";
  const style = clean(custom.style) || (stylePick ? mid(stylePick) : "");
  const subject = clean(custom.subject) || mid(picks(state, "subjectType")[0] ?? "");

  let opening: string;
  if (style) {
    const noArticle = /photography$/i.test(style); // "product photography", not "a product photography"
    opening = `Generate ${noArticle ? "" : article(style) + " "}${style}` + (subject ? ` of ${subject}` : "");
  } else {
    opening = "Generate an image" + (subject ? ` of ${subject}` : "");
  }

  const first = (id: string) => {
    const p = picks(state, id)[0];
    return p ? mid(p) : "";
  };
  const all = (id: string) => picks(state, id).map(mid);

  const person = compact([
    first("gender"),
    first("age"),
    first("build") && `${first("build")} build`,
    ...all("hair"),
    first("clothing") && `wearing ${first("clothing")}`,
  ]);
  const poseVisible = sectionVisible(state, "pose");
  const pose = poseVisible
    ? compact([
        clean(custom.pose),
        first("position"),
        first("orientation"),
        first("posture"),
        first("head"),
        first("gaze"),
        ...all("armsHands"),
        first("legsFeet"),
        first("interaction"),
        first("energy"),
        first("expression") && `${first("expression")} expression`,
      ])
    : [];
  out.push(sentence([opening, ...person, ...pose]));

  // 2. Setting
  const location = clean(custom.setting) || first("location");
  const bg = all("backgroundDetails");
  const settingBits = compact([
    location,
    first("timeOfDay"),
    first("weatherSeason"),
    bg.length ? `with ${joinAnd(bg)}` : "",
    first("crowdLevel"),
    first("era"),
    first("backgroundFocus") && `${first("backgroundFocus")} background`,
  ]);
  if (settingBits.length) {
    settingBits[0] = "Setting: " + settingBits[0];
    out.push(sentence(settingBits));
  }

  // 3. Composition
  out.push(
    sentence([
      first("shotType"),
      first("cameraAngle"),
      first("placement"),
      clean(custom.composition),
    ])
  );

  // 4. Lighting
  out.push(
    sentence([...all("naturalLight"), ...all("studioLight"), ...all("stylizedLight"), clean(custom.lighting)])
  );

  // 5. Mood
  const moods = all("mood");
  out.push(
    sentence([
      moods.length ? `Mood: ${joinAnd(moods)}` : "",
      first("palette"),
      clean(custom.mood),
    ])
  );

  // 6. Camera details (only when visible)
  if (sectionVisible(state, "camera") && conditionMet(OPTIONS.create.sections.find((s) => s.id === "camera")?.showWhen, state)) {
    out.push(sentence([first("lens"), first("dof"), ...all("filmLook"), clean(custom.camera)]));
  }

  // 7. Format
  const ratio = picks(state, "aspectRatio")[0];
  const fmt: string[] = [];
  if (ratio) fmt.push(`Aspect ratio ${ratio.split(" (")[0]}.`);
  const textPick = picks(state, "textInImage")[0];
  const textTypes = ["Title text", "Caption text", "Sign or label in the scene"];
  if (textPick && textTypes.includes(textPick) && clean(custom.format)) {
    fmt.push(`Include the text "${clean(custom.format)}" as ${textPick.toLowerCase()}.`);
  }
  out.push(fmt.join(" "));

  // 8. Exclusions
  out.push(sentence([...all("exclude").map((x) => x), clean(custom.exclusions)]));

  return out.filter(Boolean).join(" ");
}

/* ---------- edit ---------- */

const ALL_OPTIONS = new Set(
  OPTIONS.create.sections.flatMap((s) => s.groups.flatMap((g) => g.options))
);

function endSentence(s: string): string {
  const t = s.trim().replace(/[.\s]+$/, "");
  return t ? t + "." : "";
}

export function assembleEdit(state: BuilderState): string {
  const type = OPTIONS.edit.editTypes.find((t) => t.id === state.editType);
  if (!type) return "";
  const f = state.fields ?? {};

  const str = (k: string): string => {
    const v = f[k];
    const s = Array.isArray(v) ? v.join(", ") : clean(v);
    // Chip picks come from the create options and sit mid-sentence; typed text is used as typed.
    return ALL_OPTIONS.has(s) ? mid(s) : s;
  };
  const list = (k: string): string[] => {
    const v = f[k];
    return Array.isArray(v) ? v : v ? [v] : [];
  };
  const target = str("target");
  const change = str("change");
  const details = str("details");
  const strength = str("strength");
  const ratio = (clean(f.format as string) || "").split(" (")[0];

  let main = "";
  switch (type.id) {
    case "remove":
      if (target) main = `Remove ${target} from the image.`;
      break;
    case "replace":
      if (target || change) main = `Replace ${target || "the selected item"} with ${change || "something new"}.`;
      break;
    case "add":
      if (change) main = `Add ${change}${target ? " " + target : ""}.`;
      break;
    case "background": {
      // A picked location ("Rooftop terrace") needs an article; typed text is used as typed.
      const picked = ALL_OPTIONS.has(clean(f.change as string));
      const where = picked ? `${article(change)} ${change}` : change;
      if (change) main = `Replace the background${target ? ` behind ${target}` : ""} with ${where}.`;
      break;
    }
    case "restyle":
      if (change) main = `Restyle ${target || "the whole image"} as ${change}${strength ? `, with a ${strength} change` : ""}.`;
      break;
    case "relight":
      if (change) main = `Relight ${target || "the whole image"} with ${change}.`;
      break;
    case "retouch": {
      const items = list("change");
      if (items.length) main = `Retouch ${target || "the person"}: ${items.join(", ")}.${strength ? ` Keep the retouch ${strength}.` : ""}`;
      break;
    }
    case "expand":
      if (ratio || change)
        main = `Expand the frame${target ? " " + target : ""}${ratio ? ` to a ${ratio} aspect ratio` : ""}${change ? `, filling the new space with ${change}` : ""}.`;
      break;
    case "text":
      if (target || change) main = `Change the text ${target} to ${change}.`.replace("text  to", "text to");
      break;
  }

  const parts: string[] = [];
  if (main) {
    parts.push(main);
    // Details follow the main sentence for the types that use them (not retouch, remove, expand, restyle).
    if (details && ["replace", "add", "background", "relight", "text"].includes(type.id)) {
      parts.push(endSentence(details[0].toUpperCase() + details.slice(1)));
    }
  }
  const integration = clean(f.integration as string) || type.integrationDefault;
  if (main && integration) parts.push(endSentence(integration));

  const keep = (state.preserve ?? []).map((p) => p.trim()).filter(Boolean);
  if (main && keep.length) parts.push(`Keep ${joinAnd(keep)} exactly as they are.`);

  return parts.join(" ");
}

/* ---------- entry point ---------- */

export function assemble(state: BuilderState): string {
  return state.mode === "edit" ? assembleEdit(state) : assembleCreate(state);
}
