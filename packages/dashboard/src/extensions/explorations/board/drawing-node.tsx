// A drawing Doodle put on the board: HTML or SVG drawn freely, in a
// sandboxed frame (drawing-html.tsx); older boards also have the fixed
// forms (a storyboard, a timeline, rules, a message, a screen or a few,
// before and after, the data kept, a play-through), still drawn here. The
// spots still open are marked quietly in place. They are drawings of before:
// only read.

import type { NodeProps } from "@xyflow/react";
import type { TFunction } from "i18next";
import { Check } from "lucide-react";
import { use, useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { BeforeAfter, Kept, Play, MessageSketch, Rules } from "./drawing-forms";
import { DoodleNote, NotesToggle } from "./drawing-notes";
import { HtmlDrawing, SpotAnswers } from "./drawing-html";
import { InteractiveSketch } from "./interactive-sketch";
import { isInteractive, waitingOf } from "./question";
import { ScreenSketch, ScreensFlow, SketchLook } from "./drawing-screen";
import { PointIcon, Scene } from "./drawing-scene";
import { OpenSpot } from "./drawing-spots";
import { Frame } from "./frame";
import { isOpenWay, type Thing, type ThingNode } from "./nodes";
import { SketchWidthsContext } from "./sketch-widths";
import { hasNotes } from "../../../../../core/src/kobble/drawing-notes.ts";

type DrawingThing = Extract<Thing, { kind: "drawing" }>;
type Drawing = DrawingThing["drawing"];

export function DrawingNode({ data }: NodeProps<ThingNode>) {
  const t = useTranslation().t;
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
          {thing.reaction === "yes" && <Agreed />}
        </>
      }
    >
      {/* A drawing of before is only read: nothing in it is tapped. */}
      <div inert className="contents [&_[data-slot=button]]:hidden">
        <SketchLook value={data.page.look}>
          <Body
            thing={thing}
            notesHidden={notesHidden}
            onNeed={onNeed}
            open={false}
          />
        </SketchLook>
      </div>
    </Frame>
  );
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
  open,
}: Readonly<{
  thing: DrawingThing;
  notesHidden: boolean;
  onNeed: (need: number) => void;
  open: boolean;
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
  return (
    <>
      <InteractiveSketch
        sketch={thing.id}
        html={drawing.html}
        tokens={drawing.tokens}
        sent={thing.sent ?? null}
        starts={drawing.starts}
        open={open}
        notesHidden={notesHidden}
        onNeed={onNeed}
        say={null}
        send={() => undefined}
      />
      {drawing.note && !notesHidden && <DoodleNote note={drawing.note} />}
    </>
  );
}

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

// A drawing the team agreed with, before there were cards.
function Agreed() {
  const t = useTranslation().t;
  return (
    <span className="flex h-6 items-center gap-1 rounded-full bg-solved px-2 text-[11.5px] font-medium text-solved-foreground">
      <Check aria-hidden className="size-3.5" />
      {t("sketch.agreed")}
    </span>
  );
}
