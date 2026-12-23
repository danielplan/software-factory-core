// A drawing in HTML or SVG on the board: shown in a sandboxed frame (no
// scripts, no network), as tall as its content and never scrolling (wider than
// the frame, it is scaled down to fit), with the product's look
// there to borrow from as CSS variables. A spot still open (data-open) is
// marked by Doodle's notes (drawing-notes.tsx), like a new part; one that
// carries answers (data-choices) has them
// under the frame to tap, said to Doodle at once; the others Doodle asks in
// the chat's question box. A spot that says something (data-say) is clicked:
// the page listens on the frame's document and says those words to Doodle as
// the team's own; the frame runs no code of its own.

import { use, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  frameDocument,
  HTML_FRAME_WIDTH,
  sketchContentWidth,
} from "../../../../../core/src/kobble/drawing-document.ts";
import { fitScale, spotsWithAnswers, watchSays } from "./drawing-frame";
import { placeNotes } from "./drawing-notes";
import { PartChoices, PartPick, Say } from "./drawing-part";

export function HtmlDrawing({
  html,
  tokens,
  onNeed,
  sketch,
  notesHidden,
}: Readonly<{
  // Which drawing this is, for its notes to be drawn step by step once.
  sketch: string;
  notesHidden: boolean;
  html: string;
  tokens?: Record<string, string>;
  // How wide the sketch needs to be, for its card (sketch-widths.ts).
  onNeed: (need: number) => void;
}>) {
  const t = useTranslation().t;
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(120);
  // Counts the frame's loads: its body is a new one each time.
  const [loads, setLoads] = useState(0);
  const say = use(Say);
  useEffect(() => {
    const doc = frame.current?.contentDocument;
    const body = doc?.body;
    if (!body) return;
    const contentWidth = () =>
      sketchContentWidth(body.scrollWidth, body.clientWidth);
    const fit = () => {
      body.style.zoom = "1";
      // What the sketch needs is measured at the width every card starts
      // with, so a card that grew is measured the same way and stays.
      body.style.width = `${String(HTML_FRAME_WIDTH)}px`;
      onNeed(contentWidth());
      body.style.width = "";
      // A sketch never scrolls: one still wider than its frame is zoomed down
      // to its width, and the frame is as tall as the result. The body is
      // measured, not the page: with both hidden (drawing-frame.ts) the body
      // clips its own overflow, so the page never sees it.
      const scale = fitScale(contentWidth(), body.clientWidth);
      body.style.zoom = String(scale);
      setHeight(Math.ceil(body.getBoundingClientRect().height));
      // Doodle's notes go where the parts are now.
      placeNotes(doc, { id: sketch, html }, notesHidden, t);
    };
    // What can move a part without changing the sketch's size.
    let next = 0;
    const moved = () => {
      cancelAnimationFrame(next);
      next = requestAnimationFrame(fit);
    };
    const MOVES = ["change", "toggle", "click", "transitionend"];
    for (const event of MOVES) doc.addEventListener(event, moved, true);
    const watch = new ResizeObserver(fit);
    watch.observe(body);
    fit();
    return () => {
      watch.disconnect();
      cancelAnimationFrame(next);
      for (const event of MOVES) doc.removeEventListener(event, moved, true);
    };
  }, [loads, onNeed, sketch, html, notesHidden, t]);
  useEffect(() => {
    const doc = frame.current?.contentDocument;
    if (!doc || !say) return;
    return watchSays(doc, say);
  }, [loads, say]);
  return (
    <iframe
      ref={frame}
      title={t("sketch.frame")}
      // Scripts stay off (no allow-scripts): the page only reads the
      // frame's height and listens for clicks on its spots (data-say), which
      // same-origin lets it do safely.
      sandbox="allow-same-origin"
      srcDoc={frameDocument(html, tokens, say !== null)}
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
  const pick = use(PartPick);
  const spots = spotsWithAnswers(html);
  // A sketch that is only shown (a way waiting for its pick) has none to tap.
  if (spots.length === 0 || !pick) return null;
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
