// What a drawing in HTML or SVG may hold (the draw tool, drawings.ts). It is
// shown in a sandboxed frame without scripts, so these checks keep it safe:
// no scripts, no way out to the network. An interactive sketch may have
// inline scripts and handlers, run apart from everything (decision 0110);
// everything else stays refused. Its words are never counted or cut
// (short labels are advice in Doodle's guide, not a rule). Each refusal says
// why in a line. Icons are plain inline SVG: shapes need nothing from outside.

import { HTML_DRAWING_MAX } from "@software-factory/core";

import { Refused } from "../../refused.ts";

// What can run or reach out: scripts, handlers, frames, forms, outside
// styles and anything fetched from an address.
const NOT_ALLOWED: [RegExp, string][] = [
  [/<\s*script\b/i, "script"],
  [/\son[a-z]+\s*=/i, "event handler (onclick …)"],
  [/javascript\s*:/i, "javascript: address"],
  [
    /<\s*(iframe|object|embed|link|meta|base|form|audio|video|foreignObject)\b/i,
    "element that loads or runs something",
  ],
  [/@import\b/i, "@import"],
];

// The namespace every SVG declares is not a network address.
const NAMESPACE =
  /xmlns(?::\w+)?\s*=\s*["']http:\/\/www\.w3\.org\/[^"']*["']/gi;

// An address an attribute may hold: the drawing itself (#id) or a picture
// inside it (data:image/…).
const OWN_ADDRESS = /^(#|data:image\/)/i;

function refuseOutside(html: string): void {
  const bare = html.replaceAll(NAMESPACE, "");
  if (/(?:https?:)?\/\/[a-z0-9]/i.test(bare))
    throw new Refused(
      "A drawing holds no web address: it is shown without network access. Draw what the picture shows with shapes and words.",
    );
  for (const found of bare.matchAll(
    /\b(?:src|href|xlink:href|action|poster|srcset)\s*=\s*["']?([^"'\s>]*)/gi,
  ))
    if (!OWN_ADDRESS.test(found[1] ?? ""))
      throw new Refused(
        "A drawing's src and href stay inside it (#id or data:image/…): it is shown without network access.",
      );
  for (const found of bare.matchAll(/url\(\s*["']?([^"')]*)/gi))
    if (!OWN_ADDRESS.test(found[1] ?? ""))
      throw new Refused(
        "A url() in a drawing stays inside it (#id or data:image/…): it is shown without network access.",
      );
}

const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
  "&apos;": "'",
  "&nbsp;": " ",
};

// The html without its comments.
function withoutComments(html: string): string {
  let rest = html;
  for (;;) {
    const start = rest.indexOf("<!--");
    const end = rest.indexOf("-->", start);
    if (start < 0 || end < 0) return rest;
    rest = `${rest.slice(0, start)} ${rest.slice(end + 3)}`;
  }
}

// The elements whose content is never read as text.
const HIDDEN = ["script", "style", "title", "desc", "defs"];

// The html without those elements, each from its start tag to its end tag.
function withoutElements(html: string): string {
  let rest = html;
  for (const name of HIDDEN)
    for (;;) {
      const lower = rest.toLowerCase();
      const start = lower.indexOf(`<${name}`);
      const close = lower.indexOf(`</${name}`, start);
      if (start < 0 || close < 0) break;
      const end = rest.indexOf(">", close);
      rest = `${rest.slice(0, start)} ${end < 0 ? "" : rest.slice(end + 1)}`;
    }
  return rest;
}

// The pieces of text between tags.
function textRuns(html: string): string[] {
  const runs: string[] = [];
  let rest = html;
  for (;;) {
    const open = rest.indexOf("<");
    const close = rest.indexOf(">", open);
    if (open < 0 || close < 0) return [...runs, rest];
    runs.push(rest.slice(0, open));
    rest = rest.slice(close + 1);
  }
}

// A text with its entities (&amp;, &quot;, &#8217; …) written as the letters
// they stand for, as the browser reads them: a spot's words are compared with
// what the page sends.
function decoded(text: string): string {
  return text.replaceAll(
    /&(?:amp|lt|gt|quot|apos|nbsp|#\d{1,7}|#x[\da-f]{1,6});/gi,
    (found) => {
      const code = /^&#(x?)([\da-f]+);$/i.exec(found);
      if (!code) return ENTITIES[found.toLowerCase()] ?? found;
      const point = Number.parseInt(code[2] ?? "", code[1] ? 16 : 10);
      return point > 0 && point <= 0x10ffff
        ? String.fromCodePoint(point)
        : found;
    },
  );
}

// The text a person reads in a drawing, one piece per run between tags
// (what style, scripts, comments and the tags themselves hide is not text).
export function labelsOf(html: string): string[] {
  return textRuns(withoutElements(withoutComments(html)))
    .map((one) => decoded(one).replaceAll(/\s+/g, " ").trim())
    .filter(Boolean);
}

// The names of the spots still open (data-open="Delivery time").
export function openSpots(html: string): string[] {
  return [...html.matchAll(/\bdata-open\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)]
    .map((one) => (one[1] ?? one[2] ?? "").trim())
    .filter(Boolean);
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

// Each open spot that carries answers to tap (data-choices="Morning|Evening"
// beside its data-open), in the drawing's order: its name and its answers,
// as many and as long as Doodle wrote them (the board shows them under the
// drawing).
export function spotAnswers(
  html: string,
): { open: string; choices: string[] }[] {
  return tagsOf(html)
    .filter((tag) => tag.toLowerCase().includes("data-choices="))
    .flatMap((tag) => {
      const name = attrOf(tag, "data-open");
      const words = attrOf(tag, "data-choices")
        .split("|")
        .map((one) => one.trim())
        .filter(Boolean);
      return name ? [{ open: name, choices: words }] : [];
    });
}

// The words each spot that says something when clicked carries
// (data-say="We go with B"), in the drawing's order. A click on it sends
// exactly these words to Doodle as the team's message.
export function saysOf(html: string): string[] {
  return tagsOf(html)
    .filter((tag) => tag.toLowerCase().includes("data-say="))
    .map((tag) => decoded(attrOf(tag, "data-say")))
    .filter(Boolean);
}

// Inline scripts and handlers, which an interactive sketch may have; a script
// from an address stays, to be refused.
const INLINE_SCRIPT =
  /<script\b(?![^>]*\bsrc\s*=)[^>]*>[\s\S]*?<\/script\s*>/gi;
const HANDLER = /\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;

export const withoutScripts = (html: string): string =>
  html.replaceAll(INLINE_SCRIPT, " ").replaceAll(HANDLER, " ");

// What a control must use so its answer is sent and, after a reload, shown
// again: without them the sketch starts over beside what was sent.
function refuseForgetful(html: string): void {
  for (const needed of ["kobble.answer", "kobble.state"])
    if (!html.includes(needed))
      throw new Refused(
        `An interactive sketch uses ${needed}: kobble.answer(words, state) on load and on every change, and on load it starts from kobble.state when that is not null, so a sent answer is still shown after a reload.`,
      );
}

const SLIDER = /<input\b[^>]*\btype\s*=\s*["']?range\b/i;

// Whether the drawing begins with the box of its control and draws the screen
// after it, outside: its own tags are counted to find where it ends.
function boxedFirst(html: string): boolean {
  const bare = withoutElements(withoutComments(html)).trim();
  const [box, name] =
    /^<([a-z][a-z0-9-]*)\b[^>]*\sdata-control\b[^>]*>/i.exec(bare) ?? [];
  if (!box || !name) return false;
  let depth = 1;
  const tags = new RegExp(`<(/?)${name}\\b[^>]*>`, "gi");
  tags.lastIndex = box.length;
  for (let tag = tags.exec(bare); tag; tag = tags.exec(bare)) {
    depth += tag[1] ? -1 : 1;
    if (depth === 0) return /<[a-z]/i.test(bare.slice(tags.lastIndex));
  }
  return false;
}

// A slider is no part of the screen it changes: it sits in a box of its own.
function refuseLooseSlider(html: string): void {
  if (SLIDER.test(html) && !boxedFirst(html))
    throw new Refused(
      "Begin the drawing with <div data-control>…</div> holding the slider alone, then draw the screen after it, outside: so the two are told apart.",
    );
}

// The drawing, when it is safe to show: HTML or SVG that cannot reach out, nor
// run unless it is an interactive sketch. Refused with why otherwise.
export function checkHtml(html: string, interactive = false): string {
  const drawing = html.trim();
  if (!drawing) throw new Refused("Draw something: html is empty.");
  if (drawing.length > HTML_DRAWING_MAX)
    throw new Refused(
      `The drawing is too big (${String(drawing.length)} letters, at most ${String(HTML_DRAWING_MAX)}): draw less, each thing once.`,
    );
  const still = interactive ? withoutScripts(drawing) : drawing;
  for (const [found, what] of NOT_ALLOWED)
    if (found.test(still))
      throw new Refused(
        `A drawing holds no ${what}: ${interactive ? "it loads nothing and goes nowhere." : "it is shown in a sandbox that runs nothing. Draw it with HTML, CSS and SVG alone, or set interactive for a control of its own."}`,
      );
  refuseOutside(still);
  if (interactive) {
    refuseForgetful(drawing);
    refuseLooseSlider(drawing);
  }
  return drawing;
}

// A card's content: the interactive frame's safety alone, none of a
// drawing's own rules.
export function checkCardHtml(html: string): string {
  const content = html.trim();
  if (!content) throw new Refused("A card holds something: content is empty.");
  if (content.length > HTML_DRAWING_MAX)
    throw new Refused(
      `The card is too big (${String(content.length)} letters, at most ${String(HTML_DRAWING_MAX)}): write less, or make two cards.`,
    );
  const still = withoutScripts(content);
  for (const [found, what] of NOT_ALLOWED)
    if (found.test(still))
      throw new Refused(
        `A card holds no ${what}: it loads nothing and goes nowhere.`,
      );
  refuseOutside(still);
  return content;
}
