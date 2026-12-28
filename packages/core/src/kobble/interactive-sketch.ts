// A sketch with controls of its own (decision 0110): scripts run in it, so it
// is kept apart from everything. Its frame has no same origin, so it cannot
// reach the page, its storage or its sign-in; its policy loads nothing from
// anywhere. Around it is a frame of Kobble's own whose policy lets no frame
// go to another address, which the sketch's own policy cannot stop. The page
// hears from it only by messages, which it checks (sketch-messages.ts).

import { documentWith, HTML_FRAME_WIDTH } from "./drawing-document.ts";
import { notesScript } from "./drawing-notes.ts";

// The sketch's frame and Kobble's around it: scripts, and nothing else.
export const SKETCH_SANDBOX = "allow-scripts";

// What an interactive sketch may load: nothing from outside, only its own
// inline styles and scripts.
const SKETCH_POLICY =
  "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; font-src data:";

const WRAPPER_POLICY = `${SKETCH_POLICY}; frame-src 'none'`;

// Kobble's own scripts in the frame are named, so an error in them is told
// apart from one in the drawing's.
const OWN = "kobble-frame";

// How often the sketch says it is alive.
export const BEAT_MS = 500;

export type SketchSettings = {
  // The state last sent, as the sketch gave it (JSON text), or none.
  state: string | null;
  // What Doodle's notes say, in the team's language, and whether they show.
  notes: { new: string; here: string; open: string; hidden: boolean };
  // Whether a spot with data-say says its words.
  says: boolean;
  // The width every sketch is first measured at, and its padding.
  width: number;
  // Styles of Kobble's the content may use (a card's ready styles).
  styles?: string;
};

const json = (value: unknown) =>
  JSON.stringify(value).replaceAll("<", String.raw`\u003c`);

// What runs before the sketch's own scripts: `kobble.state` and
// `kobble.answer(words, state)`, and nothing that reaches out.
// A script error stops the sketch. The browser saying a resize came too late
// to be told ("ResizeObserver loop", on a busy computer) is none.
function before(settings: SketchSettings): string {
  return `(()=>{
for(const name of ["RTCPeerConnection","webkitRTCPeerConnection","RTCDataChannel"])
try{Object.defineProperty(window,name,{value:undefined})}catch{}
const send=(m)=>parent.postMessage(Object.assign({kobble:1},m),"*");
let state=null;try{state=JSON.parse(${json(settings.state)})}catch{}
window.kobble=Object.freeze({state,answer(words,next){
send({type:"answer",words:String(words),state:JSON.stringify(next===undefined?null:next)})}});
window.__kobbleSend=send;
addEventListener("error",(e)=>{
if(String(e.message).startsWith("ResizeObserver loop"))return;
send({type:"failed",error:String(e.message).slice(0,500),ours:String(e.filename).includes("${OWN}")})});
addEventListener("keydown",(e)=>{if(e.key==="Escape")send({type:"escape"})});
send({type:"beat"});setInterval(()=>send({type:"beat"}),${String(BEAT_MS)});
})()
//# sourceURL=${OWN}-before.js`;
}

// What runs after it: the sketch's size (measured again when its frame gets
// one, which may be after it ran, with no resize to say so), a picture of it
// as it is now (its inputs' values written into it, no scripts), Doodle's
// notes, and clicks on its spots.
function after(settings: SketchSettings): string {
  const notes = notesScript({
    words: {
      new: settings.notes.new,
      here: settings.notes.here,
      open: settings.notes.open,
    },
    hidden: settings.notes.hidden,
  });
  return `(()=>{
const send=window.__kobbleSend,W=${String(settings.width)};
const b=document.body;
const picture=()=>{
const copy=b.cloneNode(true),from=b.querySelectorAll("input,textarea,select"),to=copy.querySelectorAll("input,textarea,select");
from.forEach((el,i)=>{const c=to[i];
if(el.type==="checkbox"||el.type==="radio")el.checked?c.setAttribute("checked",""):c.removeAttribute("checked");
else if(el.tagName==="TEXTAREA")c.textContent=el.value;
else if(el.tagName==="SELECT")[...c.options].forEach((o,n)=>o.toggleAttribute("selected",el.options[n].selected));
else c.setAttribute("value",el.value)});
copy.querySelectorAll("script").forEach(s=>s.remove());
for(const el of copy.querySelectorAll("*"))for(const a of [...el.attributes])if(/^on/i.test(a.name))el.removeAttribute(a.name);
const styles=[...document.querySelectorAll("style:not([data-kobble])")].map(s=>s.outerHTML).join("");
return styles+copy.innerHTML};
const over=()=>b.scrollWidth>b.clientWidth?b.scrollWidth+12:b.clientWidth;
let was="",queued=0;
const report=()=>{queued=0;watch.disconnect();
b.style.zoom="1";b.style.width=W+"px";const need=over();b.style.width="";
const wide=over(),scale=wide>b.clientWidth&&b.clientWidth>0?b.clientWidth/wide:1;b.style.zoom=String(scale);
const height=Math.ceil(b.getBoundingClientRect().height);
try{${notes}}catch(e){console.error("Doodle's notes could not be drawn",e)}
const html=picture(),now=need+" "+height+" "+html;
if(now!==was){was=now;send({type:"size",need,height});send({type:"picture",html})}
observe()};
const later=()=>{if(!queued)queued=setTimeout(report,60)};
const watch=new MutationObserver(later);
const observe=()=>watch.observe(b,{subtree:true,childList:true,attributes:true,characterData:true});
for(const e of ["input","change","click","toggle","transitionend","pointerup","keyup"])
document.addEventListener(e,later,true);
new ResizeObserver(later).observe(document.documentElement);
if(${String(settings.says)})document.addEventListener("click",(e)=>{
const spot=e.target.closest&&e.target.closest("[data-say]");
if(spot)send({type:"say",words:spot.getAttribute("data-say")})});
report();
})()
//# sourceURL=${OWN}-after.js`;
}

// Kobble's own frame around the sketch: it holds the sketch's frame and does
// with its messages what `hears` says. Only the sketch's frame is heard.
function wrapped(
  html: string,
  tokens: Record<string, string>,
  settings: SketchSettings,
  frame: { hears: string; style: string },
): string {
  const sketch = documentWith(html, tokens, {
    clickable: settings.says,
    policy: SKETCH_POLICY,
    head: `<style>${settings.styles ?? ""}</style><script data-kobble>${before(settings)}</script>`,
    tail: `<script data-kobble>${after(settings)}</script>`,
  });
  const relay = `(()=>{const f=document.querySelector("iframe");
addEventListener("message",(e)=>{if(e.source===f.contentWindow&&e.data&&e.data.kobble===1){${frame.hears}}});
f.srcdoc=${json(sketch)};})()`;
  return [
    `<!doctype html><html><head><meta charset="utf-8">`,
    `<meta http-equiv="Content-Security-Policy" content="${WRAPPER_POLICY}">`,
    `<style>${frame.style}</style></head><body>`,
    `<iframe sandbox="${SKETCH_SANDBOX}" title="sketch"></iframe>`,
    `<script>${relay}</script></body></html>`,
  ].join("");
}

// The sketch on the board: its messages are passed on to the page.
export function interactiveDocument(
  html: string,
  tokens: Record<string, string>,
  settings: SketchSettings,
): string {
  return wrapped(html, tokens, settings, {
    hears: 'parent.postMessage(e.data,"*")',
    style:
      "html,body{margin:0;overflow:hidden;height:100%}iframe{display:block;border:0;width:100%;height:100%}",
  });
}

// The card's widths, narrowest first, and what a card adds around a sketch.
const CARDS = [480, 600, 720, 840];
const EDGE = 480 - HTML_FRAME_WIDTH;

// The sketch for a picture of it, in the state sent: it runs as on the board,
// as far apart, and its frame takes the size the sketch says it needs.
export function sketchPictureDocument(
  html: string,
  tokens: Record<string, string>,
  settings: Pick<SketchSettings, "state" | "notes">,
): string {
  return wrapped(
    html,
    tokens,
    { ...settings, says: false, width: HTML_FRAME_WIDTH },
    {
      hears: `const m=e.data;if(m.type!=="size")return;
const all=${json(CARDS.map((card) => card - EDGE))};
f.style.width=(m.need<=all[0]?all[0]:all.find(w=>w>=m.need+24)||all[all.length-1])+"px";
f.style.height=Math.min(Number(m.height)||200,4000)+"px"`,
      style: `html,body{margin:0}iframe{display:block;border:0;width:${String(HTML_FRAME_WIDTH)}px;height:200px}`,
    },
  );
}
