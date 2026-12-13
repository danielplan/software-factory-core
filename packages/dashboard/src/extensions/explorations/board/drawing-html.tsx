// A drawing in HTML or SVG on the board: shown in a sandboxed frame (no
// scripts, no network), as tall as its content, with the product's look
// there to borrow from as CSS variables. A spot still open (data-open) is
// marked quietly in place; one that carries answers (data-choices) has them
// under the frame to tap, said to Doodle at once; the others Doodle asks in
// the chat's question box.

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { frameDocument, spotsWithAnswers } from "./drawing-frame";
import { PartChoices } from "./drawing-part";

export function HtmlDrawing({
  html,
  tokens,
}: Readonly<{ html: string; tokens?: Record<string, string> }>) {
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
      title={t("sketch.frame")}
      // Scripts stay off (no allow-scripts): the page only reads the
      // frame's height, which same-origin lets it do safely.
      sandbox="allow-same-origin"
      srcDoc={frameDocument(html, tokens)}
      onLoad={() => {
        setLoads((n) => n + 1);
      }}
      className="nodrag block w-full rounded-[10px] border-0"
      style={{ height }}
    />
  );
}

// The answers of the drawing's open spots, each under its name, to tap.
export function SpotAnswers({ html }: Readonly<{ html: string }>) {
  const spots = spotsWithAnswers(html);
  if (spots.length === 0) return null;
  return (
    <div className="grid gap-1.5 pt-2">
      {spots.map((spot, at) => (
        <div key={at} className="grid gap-1">
          <span className="text-[11px] font-medium text-blue">{spot.open}</span>
          <PartChoices part={at} choices={spot.choices} />
        </div>
      ))}
    </div>
  );
}
