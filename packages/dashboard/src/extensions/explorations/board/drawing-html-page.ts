// The page inside a sketch's sealed frame (drawing-html.tsx): Tailwind's
// in-browser build, loaded from Kobble's own address and never from outside,
// the sketchy look, then what Doodle drew.

export const MAX_HEIGHT = 420;
export const TAG = "kobble-sketch";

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
export function pageOf(html: string, tailwindUrl: string): string {
  return `<!doctype html><html><head><meta charset="utf-8">
<script src="${tailwindUrl}"></script>
<style>${FRAME_STYLE}</style></head><body>${html}<script>${FRAME_SCRIPT}</script></body></html>`;
}
