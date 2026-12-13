// What a drawing in HTML or SVG may hold (the draw tool, drawings.ts). It is
// shown in a sandboxed frame without scripts, so these checks keep it a
// drawing: no scripts, no way out to the network, and only short labels as
// words, never sentences or paragraphs. Each refusal says why in a line.

import { HTML_DRAWING_MAX } from "@software-factory/core";

import { Refused } from "../../refused.ts";

// The words a drawing may carry: a label is a few words, the whole drawing
// a few dozen.
export const LABEL_LIMITS = { words: 8, letters: 60, total: 90 };
// The name of a spot still open: a few words.
const OPEN_LETTERS = 40;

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
      "A drawing holds no web address: it is shown without network access. Draw what the picture shows with shapes and short labels.",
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
const HIDDEN = ["style", "title", "desc", "defs"];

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

// The text a person reads in a drawing, one piece per run between tags
// (what style, scripts, comments and the tags themselves hide is not text).
export function labelsOf(html: string): string[] {
  return textRuns(withoutElements(withoutComments(html)))
    .map((one) =>
      one
        .replaceAll(/&(?:amp|lt|gt|quot|#39|nbsp);/g, (found) => {
          return ENTITIES[found] ?? found;
        })
        .replaceAll(/\s+/g, " ")
        .trim(),
    )
    .filter(Boolean);
}

const wordsIn = (text: string) => text.split(" ").length;

function refuseLongLabels(labels: string[]): void {
  const { words, letters, total } = LABEL_LIMITS;
  const long = labels.find(
    (one) => wordsIn(one) > words || one.length > letters,
  );
  if (long)
    throw new Refused(
      `“${long.slice(0, 50)}${long.length > 50 ? "…" : ""}” is a sentence: a drawing has short labels (at most ${String(words)} words, ${String(letters)} letters), never sentences or paragraphs. Show it with a picture instead.`,
    );
  const all = labels.reduce((sum, one) => sum + wordsIn(one), 0);
  if (all > total)
    throw new Refused(
      `The drawing has ${String(all)} words; at most ${String(total)}: keep the labels that carry the point and draw the rest.`,
    );
}

// The names of the spots still open (data-open="Delivery time").
export function openSpots(html: string): string[] {
  return [...html.matchAll(/\bdata-open\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)]
    .map((one) => (one[1] ?? one[2] ?? "").trim())
    .filter(Boolean);
}

// The answers to tap a spot still open can carry (data-choices="Morning|
// Evening" beside its data-open): two to four, a few words each.
export const SPOT_CHOICES = { min: 2, max: 4, letters: 40 };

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

// Each open spot that carries answers to tap, in the drawing's order: its
// name and its answers (the board shows them under the drawing).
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

function refuseBadAnswers(html: string): void {
  const { min, max, letters } = SPOT_CHOICES;
  for (const { open, choices } of spotAnswers(html))
    if (
      choices.length < min ||
      choices.length > max ||
      choices.some((one) => one.length > letters) ||
      new Set(choices).size < choices.length
    )
      throw new Refused(
        `“${open}” has ${String(min)} to ${String(max)} different answers in data-choices, split by |, each at most ${String(letters)} letters.`,
      );
}

// The drawing, when it is one: HTML or SVG that cannot run or reach out,
// with short labels. Refused with why otherwise.
export function checkHtml(html: string): string {
  const drawing = html.trim();
  if (!drawing) throw new Refused("Draw something: html is empty.");
  if (drawing.length > HTML_DRAWING_MAX)
    throw new Refused(
      `The drawing is too big (${String(drawing.length)} letters, at most ${String(HTML_DRAWING_MAX)}): draw less, each thing once.`,
    );
  for (const [found, what] of NOT_ALLOWED)
    if (found.test(drawing))
      throw new Refused(
        `A drawing holds no ${what}: it is shown in a sandbox that runs nothing. Draw it with HTML, CSS and SVG alone.`,
      );
  refuseOutside(drawing);
  if (openSpots(drawing).some((one) => one.length > OPEN_LETTERS))
    throw new Refused(
      `A data-open names the open spot in a few words (at most ${String(OPEN_LETTERS)} letters), never the question.`,
    );
  refuseBadAnswers(drawing);
  refuseLongLabels(labelsOf(drawing));
  return drawing;
}
