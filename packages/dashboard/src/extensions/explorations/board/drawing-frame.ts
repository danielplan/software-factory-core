// The document a drawing in HTML or SVG is shown in (drawing-html.tsx): the
// product's look as CSS variables, a policy that lets it load nothing from
// outside, and the quiet mark for a spot still open.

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
html,body{margin:0}
body{padding:12px;background:var(--bg);color:var(--text);font:13px/1.4 var(--font)}
*{box-sizing:border-box}
svg{max-width:100%;height:auto}
[data-open]{position:relative;outline:1.5px dashed var(--accent);outline-offset:2px;border-radius:var(--radius)}
[data-open]::after{content:attr(data-open);position:absolute;top:-9px;right:8px;padding:0 5px;background:var(--bg);color:var(--accent);font:600 10px/1.4 var(--font)}
`;

// A token of the product's own is only a name and a short plain value.
const OWN_NAME = /^--[a-z0-9-]{1,40}$/;
const OWN_VALUE = /^[^;{}<>"'\\\n]{0,80}$/;

// The frame's document: the drawing between the tokens (ours, then the
// product's own over them) and its own styles.
export function frameDocument(
  html: string,
  own: Record<string, string> = {},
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
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${POLICY}"><style>:root{${tokens}}${BASE}</style></head><body>${html}</body></html>`;
}
