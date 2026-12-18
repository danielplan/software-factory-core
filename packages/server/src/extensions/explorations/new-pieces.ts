// A screen sketch is a collage: the product's real pieces, and the one thing
// the choice is about, new or changed, marked data-new="Status filter". A new
// piece has to fit the real ones, so this check holds it to the product's own
// look: the tokens it names exist, and a colour it writes out is one the
// product has (a token's value) or one the real pieces beside it already use.
// It looks at the colours a piece writes in its own markup; a piece that gets
// its look from a class in a style block is not seen (the guide asks for the
// same there).

import { FRAME_TOKENS } from "@software-factory/core";

import { Refused } from "../../refused.ts";

// Tags that never have an end tag.
const VOID = new Set([
  "br",
  "col",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "source",
  "wbr",
]);

// A colour as written in markup or a style: a hex value, or a colour function.
// (A # after a word character or & is an address or an entity, not a colour.)
const HEX = /(?<![\w&])#[0-9a-f]{3,8}\b/gi;
const FUNCTION = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\([^)]*\)/gi;

type Range = [start: number, end: number];

type Tag = { at: number; text: string; name: string; closing: boolean };

// The tags of the html, each from its < to its >, with where it starts and
// its name.
function tagsOf(html: string): Tag[] {
  const tags: Tag[] = [];
  for (let at = html.indexOf("<"); at >= 0;) {
    const close = html.indexOf(">", at);
    if (close < 0) break;
    const text = html.slice(at, close + 1);
    const closing = text.startsWith("</");
    const name = /^<\/?([a-z][\w:-]*)/i.exec(text)?.[1]?.toLowerCase();
    if (name) tags.push({ at, text, name, closing });
    at = html.indexOf("<", close);
  }
  return tags;
}

// A tag with nothing inside it: a void one or one that closes itself.
const aloneTag = (tag: Tag) => tag.text.endsWith("/>") || VOID.has(tag.name);

// Where a piece starting at tag `from` ends: its matching end tag (the rest
// of the drawing when it never closes; just the tag when nothing is inside).
function endOf(tags: Tag[], from: number, html: string): number {
  const first = tags[from] as Tag;
  if (aloneTag(first)) return first.at + first.text.length;
  let depth = 0;
  for (const tag of tags.slice(from)) {
    if (tag.name !== first.name || aloneTag(tag)) continue;
    depth += tag.closing ? -1 : 1;
    if (depth === 0) return tag.at + tag.text.length;
  }
  return html.length;
}

// Where each marked piece starts and ends. A piece inside a marked piece is
// part of it.
function marked(html: string): Range[] {
  const tags = tagsOf(html);
  const found: Range[] = [];
  let to = 0;
  tags.forEach((tag, index) => {
    if (tag.at < to || tag.closing || !/\sdata-new\s*=/i.test(tag.text)) return;
    to = endOf(tags, index, html);
    found.push([tag.at, to]);
  });
  return found;
}

// What of a piece of markup says how it looks: its tags and its style
// blocks, not its words, and without the addresses that point inside the
// drawing (href="#next", url(#shade)).
function lookOf(html: string): string {
  const styles = html
    .split(/<style\b/i)
    .slice(1)
    .map((rest) => rest.slice(rest.indexOf(">") + 1).split("</style")[0] ?? "");
  return [...tagsOf(html).map((tag) => tag.text), ...styles]
    .join(" ")
    .replaceAll(/href\s*=\s*["']#[^"']*["']/gi, "")
    .replaceAll(/url\(\s*["']?#[^)]*\)/gi, "");
}

const plain = (value: string) => value.toLowerCase().replaceAll(/\s+/g, "");

const coloursIn = (text: string) =>
  [...(text.match(HEX) ?? []), ...(text.match(FUNCTION) ?? [])].map(plain);

// The names a piece may use: the frame's, the product's and the drawing's own.
function knownTokens(html: string, look: Record<string, string>): Set<string> {
  const declared = html
    .split("--")
    .slice(1)
    .flatMap((rest) => {
      const name = /^[\w-]+(?=:)/.exec(rest)?.[0];
      return name ? [`--${name}`] : [];
    });
  return new Set([
    ...Object.keys(FRAME_TOKENS),
    ...Object.keys(look),
    ...declared,
  ]);
}

// The colours a piece may write out: a token's value, or one the real pieces
// (the drawing outside the marked ones) use.
function knownColours(real: string, look: Record<string, string>): Set<string> {
  const tokens = [...Object.values(FRAME_TOKENS), ...Object.values(look)];
  return new Set([
    ...tokens.flatMap((value) => [plain(value), ...coloursIn(value)]),
    ...coloursIn(lookOf(real)),
  ]);
}

// Why a piece does not fit, or nothing when it does.
function whyNot(
  piece: string,
  tokens: Set<string>,
  colours: Set<string>,
): string | undefined {
  const name = /\sdata-new\s*=\s*["']([^"']*)["']/i.exec(piece)?.[1]?.trim();
  const about = name ? `The new piece "${name}"` : "A new piece";
  const fits = "A new piece fits the real ones: use ";
  const own = lookOf(piece);
  const used = [...own.matchAll(/var\(\s*(--[\w-]+)/g)].map(
    (one) => one[1] ?? "",
  );
  const missing = used.find((token) => !tokens.has(token));
  if (missing)
    return `${about} uses ${missing}, which the product has no token for. ${fits}the product's own tokens (${[...tokens].slice(0, 12).join(", ")} …) or what the real pieces beside it use, then draw it again.`;
  const invented = coloursIn(own).find((colour) => !colours.has(colour));
  if (invented)
    return `${about} has a colour of its own (${invented}). ${fits}a token of the product (var(--accent) …) or a colour the real pieces beside it use, then draw it again. When no part of the product is close, say "A new kind of part" in its mark and still use only these.`;
  return undefined;
}

// The drawing without its marked pieces: the real ones.
function outside(html: string, ranges: Range[]): string {
  let real = "";
  let from = 0;
  for (const [start, end] of ranges) {
    real += html.slice(from, start);
    from = end;
  }
  return real + html.slice(from);
}

// Refuses a drawing whose marked piece does not fit the product's look, with
// what to change. `look` is the product's tokens as Doodle is told them.
export function checkNewPieces(
  html: string,
  look: Record<string, string>,
): void {
  const ranges = marked(html);
  if (ranges.length === 0) return;
  const real = outside(html, ranges);
  const tokens = knownTokens(html, look);
  const colours = knownColours(real, look);
  for (const [start, end] of ranges) {
    const why = whyNot(html.slice(start, end), tokens, colours);
    if (why) throw new Refused(why);
  }
}
