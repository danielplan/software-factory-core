// The quiet marks of a drawing for a piece that is new (data-new) and for a
// spot still open (data-open), and what else keeps its words readable. A label
// is one line above its outline and is always part of the layout, so nothing
// covers it and it covers nothing: its box is at least as wide as it is, and a
// table's cell or row, which takes no margin above, holds it inside. All of it
// is styles and text, so the board's frame and the picture have it alike.

// The mark of a new piece is the frame's own grey, never a token: a product's
// --muted or --accent is often a pale surface (a shadcn product's is), and a
// mark in it would not be seen.
const MARK = "#667085";

const NEW_WORDS = `padding:0 4px;color:${MARK};font:500 9px/1.4 var(--font)`;
const OPEN_WORDS =
  "padding:0 5px;color:var(--accent);font:600 10px/1.4 var(--font)";
const ABOVE =
  "position:absolute;bottom:calc(100% + 4px);left:0;width:max-content;white-space:nowrap;background:var(--bg)";
const INSIDE = "display:block;white-space:nowrap";

// Marked pieces that sit in a line (a word, a chip): made blocks, so they take
// the room above and the width their label needs.
const SMALL = ":where(span,b,i,em,strong,small,a,label,button)";
// Boxes whose style says they lay their pieces side by side: there every piece
// takes the room a marked one needs, so none sits lower than the others.
const ROW =
  ':is([style*="display:flex"],[style*="display: flex"],[style*="grid-template-columns"]):not([style*="direction:column"],[style*="direction: column"],[style*="flex-flow:column"],[style*="flex-flow: column"])';
const CELL = ":where(td,th)";

const marked = (kind: "new" | "open", words: string) => `
[data-${kind}]::after{content:attr(data-${kind});${ABOVE};${words}}
${CELL}[data-${kind}]::before{content:attr(data-${kind})}
${CELL}[data-${kind}]::before,tr[data-${kind}]>:first-child::before{${INSIDE};${words}}
${CELL}[data-${kind}]::after,tr[data-${kind}]::after{content:none}
${CELL}[data-${kind}],tr[data-${kind}]{outline-offset:0}`;

export const MARKS = `
[data-new],[data-open],${ROW}:has(>:where([data-new],[data-open]))>*{margin-top:20px!important}
${SMALL}:where([data-new],[data-open]){display:inline-block}
[data-new]{position:relative;outline:1px dotted ${MARK};outline-offset:3px;border-radius:var(--radius)}
[data-open]{position:relative;outline:1.5px dashed var(--accent);outline-offset:2px;border-radius:var(--radius)}${marked("new", NEW_WORDS)}${marked("open", OPEN_WORDS)}
`;

// About how wide a letter of each label is, never narrower, and the label's
// padding.
const LETTER = { new: { wide: 5.6, pad: 8 }, open: { wide: 6.3, pad: 10 } };
// A capital letter is wider by about this.
const CAPITAL = 1.5;
// The most a box grows for its label: about the widest sketch.
const WIDEST = 760;
const LABEL = /\sdata-(new|open)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
const ENTITIES: Record<string, string> = {
  "&amp;": "&",
  "&quot;": '"',
  "&#39;": "'",
  "&lt;": "<",
  "&gt;": ">",
};

// A label as a CSS string: nothing in it can end the string or the style.
const escaped = (one: string) => `\\${(one.codePointAt(0) ?? 0).toString(16)} `;
const quoted = (text: string) =>
  `"${text.replaceAll(/["\\<\n\r\f]/g, escaped)}"`;

// Rules for each label of the drawing: its box is at least as wide as the label
// (a smallest width the drawing sets itself, inline or by a class, stays), and a marked row's first
// cell holds it (a cell cannot read its row's words).
export function labelRules(html: string): string {
  const rules = new Set<string>();
  for (const [, kind, double, single] of html.matchAll(LABEL)) {
    const name = kind?.toLowerCase() === "open" ? "open" : "new";
    const label = (double ?? single ?? "").replaceAll(
      /&(?:amp|quot|#39|lt|gt);/g,
      (one) => ENTITIES[one] ?? one,
    );
    const { wide, pad } = LETTER[name];
    const capitals = label.match(/\p{Lu}/gu)?.length ?? 0;
    const room = Math.min(
      WIDEST,
      Math.ceil(label.length * wide + capitals * CAPITAL) + pad,
    );
    const words = quoted(label);
    // In a layer, so any smallest width the drawing sets itself wins.
    rules.add(
      `@layer marks{[data-${name}=${words}]{min-width:${String(room)}px}}`,
    );
    rules.add(
      `tr[data-${name}=${words}]>:first-child::before{content:${words}}`,
    );
  }
  return [...rules].join("\n");
}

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
