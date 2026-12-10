// A drawing Doodle put on the board: the open question drawn in one of a few
// forms (a storyboard, a timeline, rules, a message, a screen or a few,
// before and after, the data kept, a play-through), with made-up figures
// marked and the spots still open as small question cards in place. The
// board is only clicked: "Looks right" in its bar, an open spot's answer,
// said to Doodle at once; Other… or a tap on the card attaches it to the
// chat, where the team types.

import type { NodeProps } from "@xyflow/react";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { startDraft } from "../chat-draft";
import { BeforeAfter, Kept, Play, MessageSketch, Rules } from "./drawing-forms";
import { ScreenSketch, ScreensFlow } from "./drawing-screen";
import { OpenContext, OpenQuestion } from "./drawing-spots";
import { Frame, useBoardDo } from "./frame";
import type { Thing, ThingNode } from "./nodes";

type DrawingThing = Extract<Thing, { kind: "drawing" }>;
type Drawing = DrawingThing["drawing"];

export function DrawingNode({ data }: NodeProps<ThingNode>) {
  const t = useTranslation().t;
  const act = useBoardDo(data.page.exploration.id);
  const { thing } = data;
  if (thing.kind !== "drawing") return null;
  const agree = () => {
    void act("board", { do: { act: "react", id: thing.id, reaction: "yes" } });
  };
  // An open spot answered with a click, said to Doodle at once; Other…
  // starts the team's words in the chat.
  const open = {
    answer: (question: string, answer: string) => {
      void act("board", {
        do: {
          act: "react",
          id: thing.id,
          reaction: "change",
          words: `${question} → ${answer}`,
        },
      });
    },
    other: (question: string) => {
      startDraft({
        thing: thing.id,
        text: t("explore.drawing.about", { spot: question }),
      });
    },
  };
  return (
    <Frame
      data={data}
      title={thing.title}
      tag={t(`explore.drawing.forms.${thing.drawing.form}`)}
      action={<LooksRight agreed={thing.reaction === "yes"} agree={agree} />}
    >
      {thing.madeUp && (
        <span className="justify-self-start rounded-full bg-[#fff3b0] px-2 py-0.5 text-[11px] font-medium text-[#5c4f12]">
          {t("explore.drawing.madeUp")}
        </span>
      )}
      <OpenContext.Provider value={open}>
        <DrawingBody drawing={thing.drawing} />
      </OpenContext.Provider>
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
              className="grid content-start gap-1 rounded-[10px] bg-ground px-2.5 py-2 text-[12.5px] leading-snug"
            >
              <span className="flex items-center gap-1.5 text-[12px] font-semibold">
                <span className="grid size-[18px] flex-none place-items-center rounded-full bg-wash text-[10.5px] text-blue">
                  {at + 1}
                </span>
                {panel.when}
              </span>
              <span>{panel.text}</span>
              <OpenQuestion open={panel.open} className="mt-1" />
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
              <OpenQuestion open={point.open} className="mt-1" />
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
        {t("explore.drawing.agreed")}
      </span>
    );
  return (
    <button
      type="button"
      className="nodrag flex h-6 items-center gap-1 rounded-full px-2 text-[11.5px] font-medium text-label hover:bg-hover hover:text-foreground"
      onClick={agree}
    >
      <Check aria-hidden className="size-3.5" />
      {t("explore.drawing.looksRight")}
    </button>
  );
}
