// What keeps a sketch's words readable: a very long run gets places where it
// may break. It is all text, so the board's frame and the picture have it
// alike.

// A tag, with its quoted values whole.
const TAG = /(<(?:"[^"]*"|'[^']*'|[^"'<>])*>)/;
// Where the text between tags is not the drawing's words.
const OPENS = /^<(?:style|svg)\b/i;
const CLOSES = /^<\/(?:style|svg)\b/i;
// A run this long with no space is an address or a key, never a word.
const VERY_LONG = /\S{40,}/g;
// Its letters, ten at a time; an entity (&amp;) is one and is never cut.
const TEN = /(?:&#?\w+;|[^]){1,10}/gu;

const chopped = (text: string) =>
  text.replaceAll(VERY_LONG, (run) => (run.match(TEN) ?? [run]).join("\u200B"));

// A very long run gets places where it may break (a zero-width space), so it
// does not make the whole sketch shrink to fit it. Tags, styles and a picture's
// text in SVG stay as they are.
export function breakable(html: string): string {
  let skipping = false;
  return html
    .split(TAG)
    .map((part, at) => {
      if (at % 2 === 0) return skipping ? part : chopped(part);
      if (OPENS.test(part)) skipping = !part.endsWith("/>");
      else if (CLOSES.test(part)) skipping = false;
      return part;
    })
    .join("");
}
