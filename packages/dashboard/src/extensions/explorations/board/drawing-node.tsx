// A drawing Doodle put on the board: HTML or SVG drawn freely, in a
// sandboxed frame (drawing-html.tsx); older boards also have the fixed
// forms (a storyboard, a timeline, rules, a message, a screen or a few,
// before and after, the data kept, a play-through), still drawn here. The
// spots still open are marked quietly in place, an open spot's answers can
// be tapped. The board is only clicked: "Looks right" in its bar (or Pick
// this way, for one of a few ways), said to Doodle at once.

import type { NodeProps } from "@xyflow/react";
import type { TFunction } from "i18next";
import { Check } from "lucide-react";
import { use, useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { BeforeAfter, Kept, Play, MessageSketch, Rules } from "./drawing-forms";
import { DoodleNote, NotesToggle } from "./drawing-notes";
import { PartPick, type PartPicked, Say } from "./drawing-part";
import { WayPick } from "./drawing-way";
import { HtmlDrawing, SpotAnswers } from "./drawing-html";
import { InteractiveSketch, type SentAnswer } from "./interactive-sketch";
import { questionOf, type Waiting } from "./question";
import { ScreenSketch, ScreensFlow, SketchLook } from "./drawing-screen";
import { PointIcon, Scene } from "./drawing-scene";
import { OpenSpot } from "./drawing-spots";
import { Frame, useBoardDo } from "./frame";
import { isOpenWay, type Thing, type ThingNode } from "./nodes";
import { SketchWidthsContext } from "./sketch-widths";
import { hasNotes } from "../../../../../core/src/kobble/drawing-notes.ts";

type DrawingThing = Extract<Thing, { kind: "drawing" }>;
type Drawing = DrawingThing["drawing"];

export function DrawingNode({ data }: NodeProps<ThingNode>) {
  const t = useTranslation().t;
  const act = useBoardDo(data.page.exploration.id);
  const { thing } = data;
  const { widthOf, say } = use(SketchWidthsContext);
  // A way still waiting for its pick is part of the choice, not a place to
  // answer from: nothing in it is clicked but Pick this way. The ways are
  // also all as wide as the widest.
  const waiting = isOpenWay(thing);
  const [notesHidden, setNotesHidden] = useState(false);
  const onNeed = useCallback(
    (need: number) => {
      say(thing.id, { need, way: waiting });
    },
    [say, thing.id, waiting],
  );
  useEffect(
    () => () => {
      say(thing.id, null);
    },
    [say, thing.id],
  );
  if (thing.kind !== "drawing") return null;
  const agree = () => {
    void act("board", { do: { act: "react", id: thing.id, reaction: "yes" } });
  };
  // An open part's answer picked in a screen sketch, said to Doodle
  // (drawing-part.tsx).
  const picked = (part: PartPicked) => {
    void act("board", { do: { act: "part", id: thing.id, ...part } });
  };
  // A spot of an HTML sketch that says something, clicked (drawing-html.tsx).
  const said = (words: string) => {
    void act("board", { do: { act: "say", id: thing.id, words } });
  };
  const pickWay = () => {
    void act("board", { do: { act: "pick-way", id: thing.id } });
  };
  const interactive = isInteractive(thing);
  const tag = tagOf(t, thing);
  return (
    <Frame
      data={data}
      width={thing.drawing.form === "html" ? widthOf(thing.id) : undefined}
      title={thing.title}
      tag={tag}
      waiting={waitingOf(data.page, thing)}
      action={
        <>
          {thing.drawing.form === "html" &&
            hasNotes(thing.drawing.html, thing.drawing.note) && (
              <NotesToggle
                hidden={notesHidden}
                toggle={() => {
                  setNotesHidden(!notesHidden);
                }}
              />
            )}
          <Answering
            thing={thing}
            interactive={interactive}
            agree={agree}
            pickWay={pickWay}
          />
        </>
      }
    >
      <SketchLook value={data.page.look}>
        <PartPick value={waiting ? null : picked}>
          <Say value={waiting ? null : said}>
            <Body
              thing={thing}
              notesHidden={notesHidden}
              onNeed={onNeed}
              say={waiting ? null : said}
              act={act}
            />
          </Say>
        </PartPick>
      </SketchLook>
    </Frame>
  );
}

// What shows a question: a sketch with its own control until something was
// sent, and ways the chat asks about until one is picked.
function waitingOf(
  page: ThingNode["data"]["page"],
  thing: DrawingThing,
): Waiting | undefined {
  const asked = questionOf(page, thing.id);
  const interactive = isInteractive(thing);
  if (!interactive && !asked) return undefined;
  const done = interactive
    ? Boolean(thing.sent) || Boolean(asked?.answered)
    : thing.reaction === "yes";
  return done || thing.ownWords ? "answered" : "waiting";
}

// In the card's bar: a way's pick, or Looks right; an interactive sketch is
// answered by Send under it.
function Answering({
  thing,
  interactive,
  agree,
  pickWay,
}: Readonly<{
  thing: DrawingThing;
  interactive: boolean;
  agree: () => void;
  pickWay: () => void;
}>) {
  if (thing.way)
    return <WayPick picked={thing.reaction === "yes"} pick={pickWay} />;
  if (interactive) return null;
  return <LooksRight agreed={thing.reaction === "yes"} agree={agree} />;
}

// After its kind: the way it is, or its older form; a sketch with its own
// control is just a sketch.
function tagOf(t: TFunction, thing: DrawingThing): string | undefined {
  if (thing.way) {
    const key = thing.technical ? "sketch.way.technicalTag" : "sketch.way.tag";
    return t(key, { way: thing.way });
  }
  if (isInteractive(thing)) return undefined;
  return t(`sketch.forms.${thing.drawing.form}`);
}

// The drawing itself: an interactive sketch, one in HTML, or an older form.
function Body({
  thing,
  notesHidden,
  onNeed,
  say,
  act,
}: Readonly<{
  thing: DrawingThing;
  notesHidden: boolean;
  onNeed: (need: number) => void;
  say: ((words: string) => void) | null;
  act: ReturnType<typeof useBoardDo>;
}>) {
  const { drawing } = thing;
  if (drawing.form !== "html") return <DrawingBody drawing={drawing} />;
  if (!drawing.interactive)
    return (
      <HtmlBody
        sketch={thing.id}
        notesHidden={notesHidden}
        drawing={drawing}
        onNeed={onNeed}
      />
    );
  // Send under it.
  const send = ({ words, state, html }: SentAnswer) => {
    void act("board", {
      do: { act: "send", id: thing.id, words, state, picture: html },
    });
  };
  return (
    <>
      <InteractiveSketch
        sketch={thing.id}
        html={drawing.html}
        tokens={drawing.tokens}
        sent={thing.sent ?? null}
        notesHidden={notesHidden}
        onNeed={onNeed}
        say={say}
        send={send}
      />
      {drawing.note && !notesHidden && <DoodleNote note={drawing.note} />}
    </>
  );
}

const isInteractive = (thing: DrawingThing) =>
  thing.drawing.form === "html" && thing.drawing.interactive === true;

// The older, fixed forms; a drawing in HTML has its own body below.
function DrawingBody({
  drawing,
}: Readonly<{ drawing: Exclude<Drawing, { form: "html" }> }>) {
  switch (drawing.form) {
    case "storyboard":
      return (
        <ol
          className={cn(
            "m-0 grid list-none gap-2 p-0",
            PANEL_COLUMNS[drawing.panels.length] ?? "grid-cols-3",
          )}
        >
          {drawing.panels.map((panel, at) => (
            <li
              key={at}
              className="grid content-start gap-1.5 rounded-[10px] bg-ground p-1.5 pb-2 text-[12.5px] leading-snug"
            >
              <Scene icons={panel.scene} />
              <span className="flex items-center gap-1.5 px-1 text-[12px] font-semibold">
                <span className="grid size-[18px] flex-none place-items-center rounded-full bg-wash text-[10.5px] text-blue">
                  {at + 1}
                </span>
                {panel.when}
              </span>
              <span className="px-1">{panel.text}</span>
              <OpenSpot open={panel.open} className="mx-1" />
            </li>
          ))}
        </ol>
      );
    case "timeline":
      return (
        <ol className="ml-3 grid border-l-2 border-line-soft pl-5">
          {drawing.points.map((point, at) => (
            <li key={at} className="relative pb-3 text-[12.5px] leading-snug">
              <PointIcon icon={point.icon} stressed={point.stressed === true} />
              <b className="block text-[12px]">{point.at}</b>
              {point.text}
              <OpenSpot open={point.open} className="mt-1" />
            </li>
          ))}
        </ol>
      );
    case "rules":
      return <Rules rows={drawing.rows} />;
    case "message":
      return <MessageSketch drawing={drawing} />;
    case "screen":
      return <ScreenSketch screen={drawing} />;
    case "screens":
      return <ScreensFlow screens={drawing.screens} />;
    case "before-after":
      return <BeforeAfter drawing={drawing} />;
    case "data":
      return <Kept drawing={drawing} />;
    case "play":
      return <Play steps={drawing.steps} />;
  }
}

// A drawing in HTML: its frame, Doodle's words below it, then an open
// spot's answers.
function HtmlBody({
  sketch,
  notesHidden,
  drawing,
  onNeed,
}: Readonly<{
  sketch: string;
  notesHidden: boolean;
  drawing: Extract<Drawing, { form: "html" }>;
  onNeed: (need: number) => void;
}>) {
  return (
    <>
      <HtmlDrawing
        sketch={sketch}
        notesHidden={notesHidden}
        html={drawing.html}
        tokens={drawing.tokens}
        onNeed={onNeed}
      />
      {drawing.note && !notesHidden && <DoodleNote note={drawing.note} />}
      <SpotAnswers html={drawing.html} />
    </>
  );
}

// Panels in even rows: two side by side for four, three for the rest.
const PANEL_COLUMNS: Record<number, string> = {
  2: "grid-cols-2",
  4: "grid-cols-2",
};

// In the card's bar: "Looks right" to agree with it as drawn; once agreed,
// a quiet green "Agreed" (a tap takes nothing back: words in the chat do).
function LooksRight({
  agreed,
  agree,
}: Readonly<{ agreed: boolean; agree: () => void }>) {
  const t = useTranslation().t;
  if (agreed)
    return (
      <span className="flex h-6 items-center gap-1 rounded-full bg-solved px-2 text-[11.5px] font-medium text-solved-foreground">
        <Check aria-hidden className="size-3.5" />
        {t("sketch.agreed")}
      </span>
    );
  return (
    <button
      type="button"
      className="nodrag flex h-6 items-center gap-1 rounded-full px-2 text-[11.5px] font-medium text-label hover:bg-hover hover:text-foreground"
      onClick={agree}
    >
      <Check aria-hidden className="size-3.5" />
      {t("sketch.looksRight")}
    </button>
  );
}
