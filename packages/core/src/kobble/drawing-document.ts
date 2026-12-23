// The document a drawing in HTML or SVG is shown in: the product's look as CSS
// variables, a policy that lets it load nothing from outside, the quiet marks
// for a piece that is new (data-new) and for a spot still open, and what a
// spot that says something when clicked looks like. One function makes it for the board's frame (the dashboard,
// drawing-html.tsx) and for the picture a hand-off makes of the drawing (the
// server), so the picture is the drawing as the team saw it.

// A drawing's card is as wide as its sketch needs, so no word is squeezed
// apart: it starts at this width and grows in steps to the widest. Only a
// sketch wider than that is scaled down. Its height follows its content.
export const HTML_DRAWING_WIDTH = 480;
const WIDER = [600, 720];
export const HTML_DRAWING_MOST = 840;
// The card's padding and outline around the sketch, side to side.
const CARD_EDGE = 26;
// The sketch's width in the card it starts with; the hand-off's picture starts
// as wide.
export const HTML_FRAME_WIDTH = HTML_DRAWING_WIDTH - CARD_EDGE;
// The sketch's padding.
const PAD = 12;
// Room to spare in a wider card: one that only just fits is cramped.
const SPARE = 24;

// How wide a sketch's content is, its padding too: what overflows is measured
// from the left edge only (scrollWidth leaves out the padding on the right).
export function sketchContentWidth(scroll: number, client: number): number {
  return scroll > client ? scroll + PAD : client;
}

// The card's width for a sketch that needs this width at the start, never
// wider than `most` (a narrow screen's width: the card is then as wide as it).
export function sketchCardWidth(
  need: number,
  most: number = HTML_DRAWING_MOST,
): number {
  const card =
    need <= HTML_FRAME_WIDTH
      ? HTML_DRAWING_WIDTH
      : (WIDER.find((width) => width - CARD_EDGE >= need + SPARE) ??
        HTML_DRAWING_MOST);
  return Math.min(card, most);
}

// The width of the sketch inside a card.
export const sketchFrameWidth = (card: number) => card - CARD_EDGE;

// A sketch often says its boxes may shrink to nothing (min-width:0, a grid's
// minmax(0, …)), and a word then breaks apart instead of the card growing:
// those zeros are undone. A real smallest width stays.
// A declaration of no smallest width: not max-width, not a media query's
// "(min-width:0)".
const NO_WIDTH = /(?<![-\w(])(min-width\s*:\s*)0(?:px|%|r?em)?(?![\w.%])/gi;

function unsqueezed(html: string): string {
  return html
    .replace(NO_WIDTH, "$1auto")
    .replace(/(minmax\(\s*)0(?:px)?(?=\s*,)/gi, "$1auto");
}

// The look a drawing can borrow: colours, the corner radius and the font.
export const FRAME_TOKENS: Record<string, string> = {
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

// The mark of a new piece is the frame's own grey, never a token: a product's
// --muted or --accent is often a pale surface (a shadcn product's is), and a
// mark in it would not be seen.
const MARK = "#667085";

const BASE = `
html,body{margin:0;overflow:hidden}
body{padding:${PAD}px;background:var(--bg);color:var(--text);font:13px/1.4 var(--font);overflow-wrap:break-word}
*{box-sizing:border-box}
svg{max-width:100%;height:auto}
[data-new],[data-open]{margin-top:20px!important}
:where(span,b,i,em,strong,small,a,label,button):where([data-new],[data-open]){display:inline-block}
:where(span,b,i,em,strong,small,a,label,button):where([data-new],[data-open])::before{display:block;height:0;visibility:hidden;white-space:nowrap}
:where(span,b,i,em,strong,small,a,label,button)[data-new]::before{content:attr(data-new);padding:0 4px;font:500 9px/1.4 var(--font)}
:where(span,b,i,em,strong,small,a,label,button)[data-open]::before{content:attr(data-open);padding:0 5px;font:600 10px/1.4 var(--font)}
[data-new]{position:relative;outline:1px dotted ${MARK};outline-offset:3px;border-radius:var(--radius)}
[data-new]::after{content:attr(data-new);position:absolute;bottom:calc(100% + 4px);left:0;width:max-content;white-space:nowrap;padding:0 4px;background:var(--bg);color:${MARK};font:500 9px/1.4 var(--font)}
[data-open]{position:relative;outline:1.5px dashed var(--accent);outline-offset:2px;border-radius:var(--radius)}
[data-open]::after{content:attr(data-open);position:absolute;bottom:calc(100% + 4px);left:0;width:max-content;white-space:nowrap;padding:0 5px;background:var(--bg);color:var(--accent);font:600 10px/1.4 var(--font)}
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

// What the picture of a drawing runs, since the browser that takes it has no
// page around it to fit the drawing: the board's own rules (sketchCardWidth,
// then fitScale in drawing-frame.ts), written for the page. The body takes the
// width of the card the sketch needs (the picture, the whole page, is as wide);
// a sketch wider than the widest is scaled down to it and put in a box as big
// as the result. (A zoom would not do: the browser sizes the picture by the
// drawing's unscaled size.)
export const PICTURE_FIT = [
  "(()=>{const b=document.body,",
  `over=()=>b.scrollWidth>b.clientWidth?b.scrollWidth+${PAD}:b.clientWidth,`,
  "need=over(),",
  `card=need<=${HTML_FRAME_WIDTH}?${HTML_DRAWING_WIDTH}:`,
  `([${WIDER.join(",")}].find(x=>x-${CARD_EDGE}>=need+${SPARE})??${HTML_DRAWING_MOST});`,
  `b.style.width=(card-${CARD_EDGE})+"px";`,
  "const w=over(),c=b.clientWidth;",
  "if(!(w>c&&c>0))return;",
  "const s=c/w,h=Math.ceil(b.getBoundingClientRect().height*s);",
  'const box=document.createElement("div"),inner=document.createElement("div");',
  'box.style.cssText="width:"+c+"px;height:"+h+"px;overflow:clip";',
  `inner.style.cssText="width:"+w+"px;padding:${PAD}px;transform:scale("+s+");transform-origin:0 0";`,
  'inner.append(...[...b.childNodes].filter(n=>n.tagName!=="SCRIPT"));',
  'box.append(inner);b.style.padding="0";b.prepend(box)})()',
].join("");

// The frame's document: the drawing between the tokens (ours, then the
// product's own over them) and its own styles. A sketch that cannot be clicked
// (`clickable` false: a way still waiting for its pick) has no look of a spot
// to press, whatever it carries.
export function frameDocument(
  html: string,
  own: Record<string, string> = {},
  clickable = true,
): string {
  return documentOf(html, own, clickable);
}

// The same document for a picture: the one script that fits it is let run
// (by its nonce, so a script the drawing holds still does not).
export function pictureDocument(
  html: string,
  own: Record<string, string> = {},
): string {
  return documentOf(html, own, false, globalThis.crypto.randomUUID());
}

function documentOf(
  html: string,
  own: Record<string, string>,
  clickable: boolean,
  nonce?: string,
): string {
  const product = Object.entries(own).filter(
    ([name, value]) =>
      OWN_NAME.test(name) &&
      OWN_VALUE.test(value) &&
      !/url\(|@import/i.test(value),
  );
  const tokens = [...Object.entries(FRAME_TOKENS), ...product]
    .map(([name, value]) => `${name}:${value}`)
    .join(";");
  const policy = nonce ? `${POLICY}; script-src 'nonce-${nonce}'` : POLICY;
  const fit = nonce ? `<script nonce="${nonce}">${PICTURE_FIT}</script>` : "";
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><style>:root{${tokens}}${BASE}${clickable ? SAYS : ""}</style></head><body>${unsqueezed(html)}${fit}</body></html>`;
}
