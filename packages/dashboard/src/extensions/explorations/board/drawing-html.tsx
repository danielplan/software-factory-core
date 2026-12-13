// An open sketch: free HTML with Tailwind classes, drawn by Doodle, shown in
// a sandboxed frame (scripts only, no same origin) so nothing in it can touch
// the page. Inside the frame, a spot marked data-open gets a dashed box and
// each data-choice in it can be tapped; the tap is posted to the page, which
// says it in the chat: "On <title>, <open>: <choice>".

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { useBoardDo } from "./frame";

const MAX_HEIGHT = 420;
const TAG = "kobble-sketch";

const FRAME_STYLE = `
html,body{margin:0;background:#fff;color:#1f2430;font-family:"Comic Sans MS","Segoe Print",ui-rounded,system-ui,sans-serif;}
body{padding:10px;}
*{border-color:#1f2430;}
[data-open]{outline:2px dashed #3b6fd4;outline-offset:3px;border-radius:6px;}
[data-choice]{cursor:pointer;}
[data-choice]:hover{background:#e8f0ff;}
`;

const FRAME_SCRIPT = `
const tell=(m)=>parent.postMessage(Object.assign({tag:"${TAG}"},m),"*");
const size=()=>tell({height:Math.ceil(document.body.getBoundingClientRect().height)+20});
new ResizeObserver(size).observe(document.body);
addEventListener("load",size);
document.addEventListener("click",(e)=>{
  const el=e.target.closest&&e.target.closest("[data-choice]");
  if(!el)return;
  const spot=el.closest("[data-open]");
  tell({open:spot?spot.getAttribute("data-open"):"",choice:el.getAttribute("data-choice")});
});
`;

// The page of the frame: Tailwind's in-browser build, the sketchy look, then
// what Doodle drew.
function pageOf(html: string): string {
  return `<!doctype html><html><head><meta charset="utf-8">
<script src="https://cdn.jsdelivr.net/npm/@tailwindcss/browser@4"></script>
<style>${FRAME_STYLE}</style></head><body>${html}<script>${FRAME_SCRIPT}</script></body></html>`;
}

export function HtmlSketch({
  exploration,
  id,
  html,
}: Readonly<{ exploration: string; id: string; html: string }>) {
  const t = useTranslation().t;
  const act = useBoardDo(exploration);
  const frame = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(160);
  const doc = useMemo(() => pageOf(html), [html]);
  useEffect(() => {
    const listen = (event: MessageEvent) => {
      if (event.source !== frame.current?.contentWindow) return;
      const m: unknown = event.data;
      if (typeof m !== "object" || m === null) return;
      const { tag, height: tall, open, choice } = m as Record<string, unknown>;
      if (tag !== TAG) return;
      if (typeof tall === "number") setHeight(Math.max(60, tall));
      if (typeof choice === "string") {
        // Said in the chat as "On “title”: <open>: <choice>".
        const words =
          typeof open === "string" && open ? `${open}: ${choice}` : choice;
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
