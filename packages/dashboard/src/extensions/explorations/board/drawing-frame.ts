// The document a drawing in HTML or SVG is shown in (drawing-html.tsx): the
// product's look as CSS variables, a policy that lets it load nothing from
// outside, the quiet mark for a spot still open, and what a spot that says
// something when clicked looks like.

// The look a drawing can borrow: colours, the corner radius and the font.
const TOKENS: Record<string, string> = {
  "--bg": "#ffffff",
  "--surface": "#f6f7fb",
  "--text": "#141824",
  "--muted": "#667085",
  "--accent": "#3156d8",
  "--line": "#e6e6ea",
  "--radius": "10px",
  "--font": '"Inter Variable", Inter, system-ui, sans-serif',
};

// What the frame may load: nothing from outside, only what is in it.
const POLICY =
  "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:";

const BASE = `
html,body{margin:0;overflow:hidden}
body{padding:12px;background:var(--bg);color:var(--text);font:13px/1.4 var(--font);overflow-wrap:anywhere}
*{box-sizing:border-box}
svg{max-width:100%;height:auto}
[data-open]{position:relative;outline:1.5px dashed var(--accent);outline-offset:2px;border-radius:var(--radius)}
[data-open]::after{content:attr(data-open);position:absolute;top:-9px;right:8px;padding:0 5px;background:var(--bg);color:var(--accent);font:600 10px/1.4 var(--font)}
`;

// What a spot that says something (data-say) looks like, only in a sketch that
// can be clicked: a pointer, a tint on hover, and once said a check after its
// label (in the flow, so it never lies over the words).
const SAYS = `
[data-say]{cursor:pointer;border-radius:var(--radius);transition:background-color .2s}
[data-say]:hover{background-color:color-mix(in srgb,var(--accent) 10%,transparent)}
[data-say]:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
[data-say][data-said]::after{content:"\\2713";display:inline-block;flex:none;margin-left:6px;color:var(--accent);font:700 12px/1.4 var(--font)}
`;

// A token of the product's own is only a name and a short plain value.
const OWN_NAME = /^--[a-z0-9-]{1,40}$/;
const OWN_VALUE = /^[^;{}<>"'\\\n]{0,80}$/;

// The frame's document: the drawing between the tokens (ours, then the
// product's own over them) and its own styles. A sketch that cannot be clicked
// (`clickable` false: a way still waiting for its pick) has no look of a spot
// to press, whatever it carries.
export function frameDocument(
  html: string,
  own: Record<string, string> = {},
  clickable = true,
): string {
  const product = Object.entries(own).filter(
    ([name, value]) =>
      OWN_NAME.test(name) &&
      OWN_VALUE.test(value) &&
      !/url\(|@import/i.test(value),
  );
  const tokens = [...Object.entries(TOKENS), ...product]
    .map(([name, value]) => `${name}:${value}`)
    .join(";");
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${POLICY}"><style>:root{${tokens}}${BASE}${clickable ? SAYS : ""}</style></head><body>${html}</body></html>`;
}

// How much a sketch is scaled to fit its frame's width: one wider than the
// frame shrinks to it (a sketch never scrolls), one that fits stays as drawn.
export function fitScale(contentWidth: number, frameWidth: number): number {
  if (contentWidth <= 0 || frameWidth <= 0) return 1;
  return Math.min(1, frameWidth / contentWidth);
}

// The tags of the html, each from its < to its >.
function tagsOf(html: string): string[] {
  const tags: string[] = [];
  for (let open = html.indexOf("<"); open >= 0;) {
    const close = html.indexOf(">", open);
    if (close < 0) break;
    tags.push(html.slice(open, close + 1));
    open = html.indexOf("<", close);
  }
  return tags;
}

// The value of one attribute in a tag (name="…" or name='…').
function attrOf(tag: string, name: string): string {
  const start = tag.toLowerCase().indexOf(`${name}=`);
  if (start < 0) return "";
  const from = start + name.length + 1;
  const quote = tag[from];
  if (quote !== '"' && quote !== "'") return "";
  const end = tag.indexOf(quote, from + 1);
  return end < 0 ? "" : tag.slice(from + 1, end).trim();
}

// The spots still open that carry answers to tap (data-open with
// data-choices="Morning|Evening"), in the drawing's order: the board shows
// the answers under the drawing, and a tap is said to Doodle.
export function spotsWithAnswers(
  html: string,
): { open: string; choices: string[] }[] {
  return tagsOf(html)
    .filter((tag) => tag.toLowerCase().includes("data-choices="))
    .flatMap((tag) => {
      const open = attrOf(tag, "data-open");
      const choices = attrOf(tag, "data-choices")
        .split("|")
        .map((one) => one.trim())
        .filter(Boolean);
      return open && choices.length > 1 ? [{ open, choices }] : [];
    });
}

// What the page needs of the frame's document to hear its spots.
type Spot = {
  dataset: { say?: string };
  setAttribute(name: string, value: string): void;
};
type Heard = {
  target: unknown;
  key?: string;
  preventDefault?: () => void;
};
export type SayDocument = {
  addEventListener(
    type: "click" | "keydown",
    listener: (e: Heard) => void,
  ): void;
  removeEventListener(
    type: "click" | "keydown",
    listener: (e: Heard) => void,
  ): void;
  querySelectorAll(selector: string): Iterable<Spot>;
};

// The spot that says something (data-say) a click or key landed in, if any.
// The frame has its own page, so what it holds is no `Element` of ours: it is
// read by what it can do.
function spotOf(target: unknown): Spot | null {
  const closest = (target as { closest?: (s: string) => Spot | null } | null)
    ?.closest;
  return typeof closest === "function"
    ? closest.call(target, "[data-say]")
    : null;
}

// Listens on the frame's document (it runs no code of its own): a click on a
// spot with data-say sends its words, once per click, and marks the spot as
// said (a check, in the frame's styles). Each spot can be reached and pressed
// with the keyboard too. Returns what stops the listening.
export function watchSays(
  doc: SayDocument,
  say: (words: string) => void,
): () => void {
  for (const spot of doc.querySelectorAll("[data-say]")) {
    spot.setAttribute("tabindex", "0");
    spot.setAttribute("role", "button");
  }
  const hear = (event: Heard) => {
    const spot = spotOf(event.target);
    const words = spot?.dataset.say?.trim();
    if (!spot || !words) return;
    spot.setAttribute("data-said", "");
    say(words);
  };
  const press = (event: Heard) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault?.();
    hear(event);
  };
  doc.addEventListener("click", hear);
  doc.addEventListener("keydown", press);
  return () => {
    doc.removeEventListener("click", hear);
    doc.removeEventListener("keydown", press);
  };
}
