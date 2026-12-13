// A drawing in HTML or SVG on the board: shown in a sandboxed frame (no
// scripts, no network), as tall as its content, with the product's look
// there to borrow from as CSS variables. A spot still open (data-open) is
// marked quietly in place; the board only names it, Doodle asks its question
// in the chat's question box.

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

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

// The frame's document: the drawing between the tokens and its own styles.
export function frameDocument(html: string): string {
  const tokens = Object.entries(TOKENS)
    .map(([name, value]) => `${name}:${value}`)
    .join(";");
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${POLICY}"><style>:root{${tokens}}${BASE}</style></head><body>${html}</body></html>`;
}

export function HtmlDrawing({ html }: Readonly<{ html: string }>) {
  const t = useTranslation().t;
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(120);
  // Counts the frame's loads: its body is a new one each time.
  const [loads, setLoads] = useState(0);
  useEffect(() => {
    const body = frame.current?.contentDocument?.body;
    if (!body) return;
    const fit = () => {
      setHeight(Math.ceil(body.getBoundingClientRect().height));
    };
    const watch = new ResizeObserver(fit);
    watch.observe(body);
    fit();
    return () => {
      watch.disconnect();
    };
  }, [loads]);
  return (
    <iframe
      ref={frame}
      title={t("explore.drawing.frame")}
      // Scripts stay off (no allow-scripts): the page only reads the
      // frame's height, which same-origin lets it do safely.
      sandbox="allow-same-origin"
      srcDoc={frameDocument(html)}
      onLoad={() => {
        setLoads((n) => n + 1);
      }}
      className="nodrag block w-full rounded-[10px] border-0"
      style={{ height }}
    />
  );
}
