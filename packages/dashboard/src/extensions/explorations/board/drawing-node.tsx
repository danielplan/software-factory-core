// A drawing Doodle put on the board: the open question drawn in one of a few
// forms (a storyboard, a timeline, rules, a message, a screen or a few,
// before and after, the data kept, a play-through), with made-up figures
// marked and the spots still open as tinted chips. The team answers it on
// the card: "Looks right" in its bar, or a comment under it (a tap on an
// open spot starts one about that spot), said to Doodle at once.

import type { NodeProps } from "@xyflow/react";
import { Check } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { BeforeAfter, Kept, Play, MessageSketch, Rules } from "./drawing-forms";
import { ScreenSketch, ScreensFlow } from "./drawing-screen";
import { SpotContext, Spotted } from "./drawing-spots";
import { Frame, useBoardDo } from "./frame";
import type { Thing, ThingNode } from "./nodes";

type DrawingThing = Extract<Thing, { kind: "drawing" }>;
type Drawing = DrawingThing["drawing"];
type Said = { reaction: "yes" } | { reaction: "change"; words: string };

export function DrawingNode({ data }: NodeProps<ThingNode>) {
  const t = useTranslation().t;
  const act = useBoardDo(data.page.exploration.id);
  const [draft, setDraft] = useState("");
  const box = useRef<HTMLInputElement>(null);
  const { thing } = data;
  if (thing.kind !== "drawing") return null;
  const say = (said: Said) => {
    setDraft("");
    void act("board", { do: { act: "react", id: thing.id, ...said } });
  };
  const aboutSpot = (spot: string) => {
    setDraft(t("explore.drawing.about", { spot }));
    box.current?.focus();
  };
  return (
    <Frame
      data={data}
      title={thing.title}
      tag={t(`explore.drawing.forms.${thing.drawing.form}`)}
      action={<LooksRight agreed={thing.reaction === "yes"} say={say} />}
    >
      {thing.madeUp && (
        <span className="justify-self-start rounded-full bg-[#fff3b0] px-2 py-0.5 text-[11px] font-medium text-[#5c4f12]">
          {t("explore.drawing.madeUp")}
        </span>
      )}
      <SpotContext.Provider value={aboutSpot}>
        <DrawingBody drawing={thing.drawing} />
      </SpotContext.Provider>
      <form
        className="nodrag flex items-center gap-1.5 rounded-[10px] bg-ground py-1 pr-1 pl-2.5"
        onSubmit={(event) => {
          event.preventDefault();
          if (draft.trim()) say({ reaction: "change", words: draft.trim() });
        }}
      >
        <input
          ref={box}
          aria-label={t("explore.drawing.comment")}
          placeholder={t("explore.drawing.comment")}
          value={draft}
          onChange={(event) => {
            setDraft(event.target.value);
          }}
          className="min-w-0 flex-1 bg-transparent text-[12.5px] outline-none placeholder:text-faint"
        />
        {draft.trim() && (
          <button
            type="submit"
            className="rounded-[8px] bg-blue px-2.5 py-1 text-[12px] font-semibold text-white"
          >
            {t("explore.drawing.send")}
          </button>
        )}
      </form>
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
              <span>
                <Spotted text={panel.text} />
              </span>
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
              <Spotted text={point.text} />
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
// a quiet green "Agreed" (a tap takes nothing back: a comment changes it).
function LooksRight({
  agreed,
  say,
}: Readonly<{ agreed: boolean; say: (said: Said) => void }>) {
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
      onClick={() => {
        say({ reaction: "yes" });
      }}
    >
      <Check aria-hidden className="size-3.5" />
      {t("explore.drawing.looksRight")}
    </button>
  );
}
