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
  [/<\s*script\b/i, "a script"],
  [/\son[a-z]+\s*=/i, "an event handler (onclick …)"],
  [/javascript\s*:/i, "a javascript: address"],
  [
    /<\s*(iframe|object|embed|link|meta|base|form|audio|video|foreignObject)\b/i,
    "an element that loads or runs something",
  ],
  [/@import\b/i, "an @import"],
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

// The text a person reads in a drawing, one piece per run between tags
// (what style, scripts, comments and the tags themselves hide is not text).
export function labelsOf(html: string): string[] {
  return html
    .replaceAll(/<!--[\s\S]*?-->/g, " ")
    .replaceAll(/<(style|title|desc|defs)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .split(/<[^>]*>/)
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
  refuseLongLabels(labelsOf(drawing));
  return drawing;
}
