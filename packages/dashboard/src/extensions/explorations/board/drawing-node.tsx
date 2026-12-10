// A drawing Doodle put on the board: the open question drawn in one of a few
// forms (a storyboard, a timeline, rules, a message, a screen, before and
// after, the data kept, a play-through), sketch-like on purpose, with
// made-up figures marked. Under it the team answers: Yes, Change (with a
// few words) or No, said to Doodle at once.

import type { NodeProps } from "@xyflow/react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { BeforeAfter, Kept, Play, MessageSketch, Rules } from "./drawing-forms";
import { ScreenSketch, ScreensFlow } from "./drawing-screen";
import { Frame, useBoardDo } from "./frame";
import type { Thing, ThingNode } from "./nodes";

type DrawingThing = Extract<Thing, { kind: "drawing" }>;
type Drawing = DrawingThing["drawing"];
type Reaction = NonNullable<DrawingThing["reaction"]>;

export function DrawingNode({ data }: NodeProps<ThingNode>) {
  const t = useTranslation().t;
  const { thing } = data;
  if (thing.kind !== "drawing") return null;
  return (
    <Frame
      data={data}
      title={thing.title}
      tag={t(`explore.drawing.forms.${thing.drawing.form}`)}
    >
      {thing.madeUp && (
        <span className="justify-self-start rounded-full bg-[#fdf3e1] px-2 py-0.5 text-[11px] font-semibold text-[#7a4e00]">
          {t("explore.drawing.madeUp")}
        </span>
      )}
      <DrawingBody drawing={thing.drawing} />
      <Answer thing={thing} exploration={data.page.exploration.id} />
    </Frame>
  );
}

function DrawingBody({ drawing }: Readonly<{ drawing: Drawing }>) {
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
              className="grid content-start overflow-hidden rounded-[10px] border-[1.5px] border-[#cfcfc8] bg-white text-[12px] leading-snug"
            >
              <span className="flex items-center gap-1.5 bg-[#f7f7f5] px-2 py-1.5 text-[11px] font-semibold">
                <span className="grid size-4 place-items-center rounded-full bg-blue text-[9.5px] text-white">
                  {at + 1}
                </span>
                {panel.when}
              </span>
              <span className="px-2 py-2">{panel.text}</span>
            </li>
          ))}
        </ol>
      );
    case "timeline":
      return (
        <ol className="ml-1.5 grid border-l-2 border-line-soft pl-4">
          {drawing.points.map((point, at) => (
            <li key={at} className="relative pb-2 text-[12.5px] leading-snug">
              <span
                className={cn(
                  "absolute top-1 -left-[23px] size-2.5 rounded-full",
                  point.stressed ? "bg-blue" : "bg-line-soft",
                )}
              />
              <b className="block text-[12px]">{point.at}</b>
              {point.text}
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

// Panels in even rows: two side by side for four, three for the rest.
const PANEL_COLUMNS: Record<number, string> = {
  2: "grid-cols-2",
  4: "grid-cols-2",
};

// Yes, Change or No: said to Doodle at once. Change asks for a few words.
function Answer({
  thing,
  exploration,
}: Readonly<{ thing: DrawingThing; exploration: string }>) {
  const t = useTranslation().t;
  const act = useBoardDo(exploration);
  const [changing, setChanging] = useState(false);
  const [words, setWords] = useState("");
  const react = (reaction: Reaction, said?: string) => {
    setChanging(false);
    setWords("");
    void act("board", {
      do: {
        act: "react",
        id: thing.id,
        reaction,
        ...(said ? { words: said } : {}),
      },
    });
  };
  const button = (reaction: Reaction) => (
    <button
      type="button"
      aria-pressed={thing.reaction === reaction}
      className={cn(
        "min-h-8 flex-1 rounded-lg border px-2 text-[12.5px]",
        thing.reaction === reaction
          ? "border-transparent bg-[#e8f3ec] font-semibold text-[#1f6b3a]"
          : "border-line-soft hover:bg-wash",
      )}
      onClick={() => {
        if (reaction === "change") setChanging(!changing);
        else react(reaction);
      }}
    >
      {t(`explore.drawing.${reaction}`)}
    </button>
  );
  return (
    <div className="nodrag grid gap-2 border-t border-line-soft pt-2">
      <div className="flex gap-1.5">
        {button("yes")}
        {button("change")}
        {button("no")}
      </div>
      {changing && (
        <form
          className="flex gap-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            if (words.trim()) react("change", words.trim());
          }}
        >
          <input
            autoFocus
            aria-label={t("explore.drawing.whatChanges")}
            placeholder={t("explore.drawing.whatChanges")}
            value={words}
            onChange={(event) => {
              setWords(event.target.value);
            }}
            className="min-w-0 flex-1 rounded-lg border border-line-soft bg-card px-2 py-1 text-[12.5px]"
          />
          <button
            type="submit"
            className="rounded-lg bg-blue px-2.5 text-[12.5px] font-semibold text-white"
          >
            {t("explore.drawing.send")}
          </button>
        </form>
      )}
    </div>
  );
}
