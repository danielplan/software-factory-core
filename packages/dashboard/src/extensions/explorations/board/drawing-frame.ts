// What the board's frame does with a drawing in HTML or SVG (drawing-html.tsx):
// scaled to fit, its answers to tap, its spots that say something. The
// document itself is the core's (kobble/drawing-document.ts), shared with the
// picture a hand-off makes.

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
