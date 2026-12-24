// Doodle's notes on a sketch: a hand-drawn orange line around each marked part
// (data-new, data-open) and a small tag with Doodle's face, drawn over the
// sketch, never part of it. The board draws them into its frame from the page
// (the frame runs no code); the picture of a hand-off runs the same functions
// inside its own document (notesScript). So each function here uses only its
// arguments and the other functions listed there: nothing else of this module
// exists where it runs.

export const DOODLE_COLOR = "#e9a23b";

// Doodle's face, the same drawing as the dashboard's KoboldHead with Doodle's
// beret (a test holds the two together).
export const DOODLE_FACE = [
  `<svg viewBox="0 0 44 44" aria-hidden="true">`,
  `<path d="M12 22 Q2.5 21 1 35 Q8.5 34.5 13.5 29.5 Z" fill="#c6d3ff"/>`,
  `<path d="M32 22 Q41.5 21 43 35 Q35.5 34.5 30.5 29.5 Z" fill="#c6d3ff"/>`,
  `<path d="M10 28 Q10 17 22 17 Q34 17 34 28 Q34 39 22 39 Q10 39 10 28 Z" fill="#c6d3ff"/>`,
  `<circle cx="17.3" cy="29" r="2.5" fill="#1b2236"/>`,
  `<circle cx="18.175" cy="28" r="0.95" fill="#fff"/>`,
  `<circle cx="26.7" cy="29" r="2.5" fill="#1b2236"/>`,
  `<circle cx="27.575" cy="28" r="0.95" fill="#fff"/>`,
  `<ellipse cx="21" cy="18.5" rx="12.5" ry="4.4" fill="${DOODLE_COLOR}"/>`,
  `<circle cx="21" cy="13.4" r="1.7" fill="${DOODLE_COLOR}"/>`,
  `</svg>`,
].join("");

export type NoteBox = {
  left: number;
  top: number;
  right: number;
  bottom: number;
};

type Size = { width: number; height: number };

export type NoteOptions = {
  // What a tag says, with {label} for the mark's own words.
  words: { new: string; open: string };
  // Milliseconds since this sketch's notes were first drawn: the line is
  // drawn once, and drawing them again only carries on where it was.
  elapsed: number;
  // Finished at once, with nothing drawn step by step (a picture).
  still?: boolean;
  hidden?: boolean;
  color: string;
  face: string;
};

// What the notes need of a document; the frame's own is no `Document` here.
type NoteElement = {
  tagName: string;
  offsetWidth: number;
  offsetHeight: number;
  style: { cssText: string };
  textContent: string | null;
  innerHTML: string;
  className: string;
  getAttribute(name: string): string | null;
  getBoundingClientRect(): NoteBox;
  append(...nodes: unknown[]): void;
  attachShadow(options: { mode: "open" }): NoteElement;
  querySelectorAll(selector: string): Iterable<NoteElement>;
  remove(): void;
};
type TextNode = { data: string; parentElement: { tagName: string } | null };
export type NoteDocument = {
  body: NoteElement;
  documentElement: NoteElement;
  createElement(name: string): NoteElement;
  createTreeWalker(
    root: unknown,
    show: number,
  ): { nextNode(): TextNode | null };
  createRange(): {
    selectNodeContents(node: unknown): void;
    getClientRects(): Iterable<NoteBox>;
  };
  querySelector(selector: string): NoteElement | null;
  querySelectorAll(selector: string): Iterable<NoteElement>;
};

// Whether a sketch has anything of Doodle's on it: a mark, or words below.
export function hasNotes(html: string, note?: string): boolean {
  return Boolean(note) || /\sdata-(?:new|open)(?=[\s=/>])/i.test(html);
}

// Numbers from 0 to 1 that are the same for the same words.
function seeded(seed: string): () => number {
  let state = 2166136261;
  for (const letter of seed)
    state = Math.imul(state ^ (letter.codePointAt(0) ?? 0), 16777619);
  return () => {
    state = Math.imul(state ^ (state >>> 15), 2246822507);
    state = Math.imul(state ^ (state >>> 13), 3266489909);
    state ^= state >>> 16;
    return (state >>> 0) / 4294967296;
  };
}

// A loose line around a box, as drawn with a pen: corners and middles a
// little off, and the end slightly past the start.
export function penLine(box: NoteBox, seed: string): string {
  const random = seeded(seed);
  const off = (value: number) =>
    Math.round((value + random() * 2 - 1) * 10) / 10;
  const { left, top, right, bottom } = box;
  const r = Math.min(10, (right - left) / 2, (bottom - top) / 2);
  const x = (left + right) / 2;
  const y = (top + bottom) / 2;
  const at = (a: number, b: number) => `${off(a)} ${off(b)}`;
  return [
    `M ${left + r} ${top}`,
    `Q ${at(x, top)} ${at(right - r, top)}`,
    `Q ${at(right, top)} ${at(right, top + r)}`,
    `Q ${at(right, y)} ${at(right, bottom - r)}`,
    `Q ${at(right, bottom)} ${at(right - r, bottom)}`,
    `Q ${at(x, bottom)} ${at(left + r, bottom)}`,
    `Q ${at(left, bottom)} ${at(left, bottom - r)}`,
    `Q ${at(left, y)} ${at(left, top + r)}`,
    `Q ${at(left, top)} ${at(left + r, top)}`,
    `Q ${at(left + r + 5, top)} ${left + r + 10} ${top - 1}`,
  ].join(" ");
}

// How much of a box two share.
function shared(a: NoteBox, b: NoteBox): number {
  const width = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const height = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  return width > 0 && height > 0 ? width * height : 0;
}

// The places a tag may take at one box: on its top or bottom line, just
// above or below it, or beside it.
function spotsAround(box: NoteBox, size: Size): [number, number][] {
  const { width, height } = size;
  const across = [
    box.left + 8,
    box.right - width - 8,
    (box.left + box.right - width) / 2,
  ];
  const down = [
    box.top - height / 2,
    box.bottom - height / 2,
    box.top - height + 1,
    box.bottom - 1,
  ];
  const middle = (box.top + box.bottom - height) / 2;
  return [
    ...down.flatMap((y) => across.map((x): [number, number] => [x, y])),
    [box.right - 1, middle],
    [box.left - width + 1, middle],
  ];
}

// Where the tag goes: the first place at any of the boxes that covers none of
// what is taken, or else the one that covers least. Always inside the page.
export function tagSpot(
  boxes: NoteBox[],
  size: Size,
  taken: NoteBox[],
  page: Size,
): { left: number; top: number } {
  const within = (value: number, most: number) =>
    Math.max(1, Math.min(value, most - 1));
  let best = { left: 1, top: 1 };
  let least = Infinity;
  for (const box of boxes)
    for (const [x, y] of spotsAround(box, size)) {
      const left = within(x, page.width - size.width);
      const top = within(y, page.height - size.height);
      const spot = {
        left,
        top,
        right: left + size.width,
        bottom: top + size.height,
      };
      const covered = taken.reduce((sum, one) => sum + shared(spot, one), 0);
      if (covered === 0) return { left, top };
      if (covered < least) [best, least] = [{ left, top }, covered];
    }
  return best;
}

// Where the sketch's words are, and what holds words of its own.
function wordBoxes(doc: NoteDocument): NoteBox[] {
  const boxes: NoteBox[] = [];
  const walk = doc.createTreeWalker(doc.body, 4);
  for (let node = walk.nextNode(); node; node = walk.nextNode()) {
    const tag = node.parentElement?.tagName.toUpperCase();
    if (!node.data.trim() || tag === "STYLE" || tag === "SCRIPT") continue;
    const range = doc.createRange();
    range.selectNodeContents(node);
    boxes.push(...range.getClientRects());
  }
  for (const field of doc.querySelectorAll("input,textarea,select,img"))
    boxes.push(field.getBoundingClientRect());
  return boxes;
}

type Marked = { kind: "new" | "open"; label: string; boxes: NoteBox[] };

// The marked parts that show, with a line's room around each; those of the
// same kind and words are one.
function markedParts(doc: NoteDocument, page: Size): Marked[] {
  const found = new Map<string, Marked>();
  for (const part of doc.querySelectorAll("[data-new],[data-open]")) {
    const rect = part.getBoundingClientRect();
    if (rect.right <= rect.left || rect.bottom <= rect.top) continue;
    const fresh = part.getAttribute("data-new");
    const kind = fresh === null ? "open" : "new";
    // Older sketches often wrote "New: " into the mark: the tag says it once.
    const label = (fresh ?? part.getAttribute("data-open") ?? "")
      .replace(/^\s*new:/i, "")
      .trim();
    const one = found.get(`${kind} ${label}`) ?? { kind, label, boxes: [] };
    one.boxes.push({
      left: Math.max(1, rect.left - 5),
      top: Math.max(1, rect.top - 5),
      right: Math.min(page.width - 1, rect.right + 5),
      bottom: Math.min(page.height - 1, rect.bottom + 5),
    });
    found.set(`${kind} ${label}`, one);
  }
  return [...found.values()];
}

// The notes' own look: inside their shadow, so no style of the sketch reaches
// them and none of theirs reaches it.
function notesStyle(options: NoteOptions): string {
  const { color, elapsed, still } = options;
  const moving = still
    ? ""
    : `@media (prefers-reduced-motion:no-preference){.lines path{stroke-dasharray:1;animation:line .8s ease-out ${-elapsed}ms both}.tag{animation:tag .25s ease-out ${800 - elapsed}ms both}}`;
  const rules = [
    "svg.lines{position:absolute;left:0;top:0;width:1px;height:1px;overflow:visible}",
    `.lines path{fill:none;stroke:${color};stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}`,
    ".tag{position:absolute;display:flex;align-items:center;gap:4px;width:max-content;box-sizing:border-box}",
    `.tag{padding:1px 8px 1px 3px;background:#fff;color:#141824;border:1px solid ${color};border-radius:99px}`,
    ".tag{font:600 10px/14px var(--font,sans-serif);text-align:left;box-shadow:0 1px 4px rgb(20 24 36/.14)}",
    ".tag svg{width:15px;height:15px;flex:none;overflow:visible}",
    "@keyframes line{from{stroke-dashoffset:1}}",
    "@keyframes tag{from{opacity:0;transform:translateY(3px)}}",
    moving,
  ];
  return `<style>${rules.join("")}</style>`;
}

// One tag, put where it covers the fewest words.
function addTag(
  doc: NoteDocument,
  root: NoteElement,
  note: Marked,
  options: NoteOptions,
  room: { taken: NoteBox[]; page: Size },
): void {
  const { taken, page } = room;
  const tag = doc.createElement("div");
  tag.className = "tag";
  tag.style.cssText = `left:0;top:0;max-width:${page.width - 4}px`;
  tag.innerHTML = options.face;
  const words = doc.createElement("span");
  words.textContent = options.words[note.kind].replace("{label}", note.label);
  tag.append(words);
  root.append(tag);
  const size = { width: tag.offsetWidth, height: tag.offsetHeight };
  const spot = tagSpot(note.boxes, size, taken, page);
  tag.style.cssText = `left:${spot.left}px;top:${spot.top}px;max-width:${page.width - 4}px`;
  taken.push({
    ...spot,
    right: spot.left + size.width,
    bottom: spot.top + size.height,
  });
}

// Draws the notes over the sketch, taking away those drawn before.
export function drawNotes(doc: NoteDocument, options: NoteOptions): void {
  doc.querySelector("doodle-notes")?.remove();
  if (options.hidden) return;
  const body = doc.body.getBoundingClientRect();
  const page = { width: body.right, height: body.bottom };
  const notes = markedParts(doc, page);
  if (notes.length === 0) return;
  const host = doc.createElement("doodle-notes");
  host.style.cssText =
    "position:absolute;left:0;top:0;width:0;height:0;pointer-events:none;z-index:2147483647";
  const root = host.attachShadow({ mode: "open" });
  const line = (note: Marked, box: NoteBox, at: number) => {
    const d = penLine(box, `${note.kind} ${note.label} ${at}`);
    return `<path pathLength="1" d="${d}"/>`;
  };
  const lines = notes.flatMap((note) =>
    note.boxes.map((box, at) => line(note, box, at)),
  );
  root.innerHTML = `${notesStyle(options)}<svg class="lines" aria-hidden="true">${lines.join("")}</svg>`;
  doc.documentElement.append(host);
  const room = { taken: wordBoxes(doc), page };
  for (const note of notes) addTag(doc, root, note, options, room);
}

// The same notes for a picture, finished, as a script of its own document.
export function notesScript(
  // In a frame the page cannot reach into: the team's words, kept moving.
  frame?: { words: NoteOptions["words"]; hidden: boolean },
): string {
  const functions = [
    seeded,
    penLine,
    shared,
    spotsAround,
    tagSpot,
    wordBoxes,
    markedParts,
    notesStyle,
    addTag,
    drawNotes,
  ];
  // The picture is read by the builder and on the card, which speak English.
  const options: NoteOptions = {
    words: frame?.words ?? { new: "New: {label}", open: "? {label}" },
    hidden: frame?.hidden ?? false,
    elapsed: 0,
    still: true,
    color: DOODLE_COLOR,
    face: DOODLE_FACE,
  };
  const data = JSON.stringify(options).replaceAll("<", String.raw`\u003c`);
  return `(()=>{${functions.map(String).join("\n")}\ndrawNotes(document,${data})})()`;
}
