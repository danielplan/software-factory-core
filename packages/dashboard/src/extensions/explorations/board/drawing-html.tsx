// An open sketch: free HTML with Tailwind classes, drawn by Doodle, shown in
// a sandboxed frame (scripts only, no same origin) so nothing in it can touch
// the page. Inside the frame, a spot marked data-open gets a dashed box and
// each data-choice in it can be tapped; the tap is posted to the page, which
// says it in the chat: "On <title>, <open>: <choice>".

// Tailwind's in-browser build, bundled with the page and served by Kobble.
import tailwindBrowser from "@tailwindcss/browser?url";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { MAX_HEIGHT, pageOf, TAG } from "./drawing-html-page";
import { useBoardDo } from "./frame";

export function HtmlSketch({
  exploration,
  id,
  html,
}: Readonly<{ exploration: string; id: string; html: string }>) {
  const t = useTranslation().t;
  const act = useBoardDo(exploration);
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(160);
  const doc = useMemo(
    () => pageOf(html, new URL(tailwindBrowser, window.location.href).href),
    [html],
  );
  useEffect(() => {
    const listen = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      const m: unknown = event.data;
      if (typeof m !== "object" || m === null) return;
      const { tag, height: tall, open, choice } = m as Record<string, unknown>;
      if (tag !== TAG) return;
      if (typeof tall === "number") setHeight(Math.max(60, tall));
      if (typeof choice === "string") {
        // Said in the chat as "On “title”, <open>: <choice>".
        const words =
          typeof open === "string" && open
            ? `, ${open}: ${choice}`
            : `: ${choice}`;
        void act("board", {
          do: { act: "react", id, reaction: "change", words },
        });
      }
    };
    window.addEventListener("message", listen);
    return () => {
      window.removeEventListener("message", listen);
    };
  }, [act, id]);
  return (
    <iframe
      ref={frame}
      srcDoc={doc}
      title={t("explore.drawing.htmlFrame")}
      sandbox="allow-scripts"
      className="nodrag nowheel block w-full rounded-[8px] border border-line-soft bg-white"
      style={{ height: Math.min(height, MAX_HEIGHT) }}
    />
  );
}
