// A UI sketch on the board: one screen in a phone or a browser frame, drawn
// from a few named parts (a header, tabs, cards, items, inputs, buttons, the
// bottom navigation …), or a few screens in a row with what takes you from
// one to the next. Calm greys and one blue, so it reads as a sketch of the
// screen, not the finished app.

import { ChevronRight, ImageIcon, Play } from "lucide-react";
import { createContext, type CSSProperties, use, useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { Flip, Tabs } from "./drawing-use";
import { GoesOn, PartChoices, USE } from "./drawing-part";
import { TryFlow } from "./drawing-try";
import { OpenSpot } from "./drawing-spots";
import {
  Badge,
  InputPart,
  ItemPart,
  SearchPart,
  TONES,
} from "./drawing-screen-parts";

import type { Thing } from "./nodes";

type Drawing = Extract<Thing, { kind: "drawing" }>["drawing"];
type ScreenDrawing = Extract<Drawing, { form: "screen" }>;
type Part = ScreenDrawing["parts"][number];
type OneScreen = Pick<ScreenDrawing, "screen" | "device" | "parts">;

export function ScreenSketch({
  screen,
  at,
}: Readonly<{
  screen: OneScreen;
  // Its place in a row of screens, for what a tap on a part says.
  at?: number;
}>) {
  const desktop = screen.device === "desktop";
  const look = use(SketchLook);
  return (
    <figure
      aria-label={screen.screen}
      style={styleOf(look)}
      className={cn(
        "m-0 flex flex-col overflow-hidden border border-border bg-background text-foreground shadow-[0_1px_2px_rgb(20_24_36/0.05)]",
        desktop
          ? "w-full rounded-[10px]"
          : "mx-auto min-h-[340px] w-[220px] rounded-[26px]",
      )}
    >
      {desktop ? (
        <div className="flex items-center gap-1.5 border-b border-border bg-muted px-2.5 py-1.5">
          <span className="size-2 rounded-full bg-border" />
          <span className="size-2 rounded-full bg-border" />
          <span className="size-2 rounded-full bg-border" />
          <span className="ml-2 flex-1 truncate rounded bg-card px-2 py-0.5 text-[10.5px] text-muted-foreground">
            {screen.screen}
          </span>
        </div>
      ) : (
        <div className="flex justify-center pt-2 pb-1">
          <span className="h-1.5 w-12 rounded-full bg-border" />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 px-3 pt-1 pb-3 text-[11.5px] leading-snug">
        {screen.parts.map((part, index) => (
          <UsablePart key={index} screen={at} index={index} part={part} />
        ))}
      </div>
      {!desktop && (
        <span className="pb-1.5 text-center text-[10px] text-muted-foreground">
          {screen.screen}
        </span>
      )}
    </figure>
  );
}

// The theme tokens of the product the sketch is drawn in (product-look.ts
// on the server), given by the drawing's card: the sketch's colours,
// corners and font are the app's. None: Kobble's own look.
export const SketchLook = createContext<Record<string, string>>({});

function styleOf(look: Record<string, string>): CSSProperties {
  return {
    ...look,
    ...(look["--font-sans"] ? { fontFamily: "var(--font-sans)" } : {}),
  };
}

// How wide a screen's column is in a row: a phone, or a computer screen.
export const phoneWidth = 220;
export const desktopWidth = 300;

// A few screens in a row, the step between each pair on its arrow, each on
// the device it says (the product's: a computer for a web app); or, while
// the team tries it, one screen at a time, the parts that lead on taking
// them to the next.
export function ScreensFlow({
  screens,
}: Readonly<{
  screens: (OneScreen & { then?: string })[];
}>) {
  const t = useTranslation().t;
  const [trail, setTrail] = useState<number[] | null>(null);
  if (trail) {
    const at = trail.at(-1) ?? 0;
    const screen = screens[at] ?? screens[0];
    return (
      <TryFlow
        at={at}
        of={screens.length}
        then={at < screens.length - 1 ? screen?.then : undefined}
        go={(next) => {
          setTrail([...trail, next]);
        }}
        back={
          trail.length > 1
            ? () => {
                setTrail(trail.slice(0, -1));
              }
            : undefined
        }
        done={() => {
          setTrail(null);
        }}
      >
        {screen && <ScreenSketch screen={screen} at={at} />}
      </TryFlow>
    );
  }
  return (
    <div className="grid gap-2">
      <button
        type="button"
        {...USE}
        className="nodrag nopan flex h-7 items-center gap-1.5 justify-self-start rounded-full bg-wash px-3 text-[12px] font-medium text-blue transition-colors duration-200 hover:bg-blue hover:text-white"
        onClick={() => {
          setTrail([0]);
        }}
      >
        <Play aria-hidden className="size-3.5" />
        {t("sketch.part.tryIt")}
      </button>
      <div className="flex items-start gap-1">
        {screens.map((screen, at) => (
          <div key={at} className="flex items-start gap-1">
            <div
              className="shrink-0"
              style={{
                width: screen.device === "desktop" ? desktopWidth : phoneWidth,
              }}
            >
              <ScreenSketch screen={screen} at={at} />
            </div>
            {at < screens.length - 1 && (
              <div className="flex w-[64px] shrink-0 flex-col items-center gap-1 pt-[150px] text-center text-[10.5px] leading-tight text-label">
                <ChevronRight aria-hidden className="size-5 text-blue" />
                {screen.then}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// A part of the sketch: an open part with answers is decided by picking
// one; a part that leads on takes you there while the flow is tried.
function UsablePart({
  screen,
  index,
  part,
}: Readonly<{ screen?: number; index: number; part: Part }>) {
  if (part.type === "open" && part.choices)
    return (
      <div className="grid gap-1.5">
        <ScreenPart part={part} />
        <PartChoices screen={screen} part={index} choices={part.choices} />
      </div>
    );
  return (
    <GoesOn goes={part.goes}>
      <ScreenPart part={part} />
    </GoesOn>
  );
}

function ScreenPart({ part }: Readonly<{ part: Part }>) {
  switch (part.type) {
    case "header":
      return (
        <div className="-mx-3 flex items-center justify-between border-b border-border px-3 pb-2">
          <b className="text-[13.5px]">{part.text}</b>
          {part.meta && (
            <span className="text-[11px] font-medium text-primary">
              {part.meta}
            </span>
          )}
        </div>
      );
    case "tabs":
      return <Tabs part={part} />;
    case "search":
      return <SearchPart text={part.text} />;
    case "open":
      return <OpenSpot open={part.open} fallback={part.text} />;
    case "heading":
      return <b className="text-[15px] leading-tight">{part.text}</b>;
    case "stat":
      return (
        <div className="grid">
          <span className="text-[10.5px] text-muted-foreground">
            {part.label}
          </span>
          <b className="text-[18px] leading-tight">{part.text}</b>
        </div>
      );
    case "banner":
      return (
        <div
          className={cn("rounded-lg px-2.5 py-2", TONES[part.tone ?? "info"])}
        >
          {part.text}
        </div>
      );
    case "image":
      return (
        <div className="grid aspect-[16/9] place-items-center rounded-lg bg-muted text-[10.5px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <ImageIcon aria-hidden className="size-3.5" />
            {part.text}
          </span>
        </div>
      );
    default:
      return <ControlPart part={part} />;
  }
}

// The parts people read through or press: cards, items, lists, inputs,
// checkboxes, switches, buttons, badges, the bottom navigation.
function ControlPart({ part }: Readonly<{ part: Part }>) {
  switch (part.type) {
    case "card":
      return (
        <div className="grid gap-0.5 rounded-lg border border-border p-2.5 shadow-[0_1px_2px_rgb(20_24_36/0.05)]">
          <b className="text-[12px]">{part.text}</b>
          {part.meta && (
            <span className="text-muted-foreground">{part.meta}</span>
          )}
        </div>
      );
    case "item":
      return <ItemPart part={part} />;
    case "list":
      return (
        <div className="grid">
          {part.text && <b className="pb-1 text-[11px]">{part.text}</b>}
          {(part.items ?? []).map((item, at) => (
            <span key={at} className="border-b border-border py-1">
              {item}
            </span>
          ))}
        </div>
      );
    case "row":
      return (
        <div className="flex justify-between gap-2 border-b border-border pb-1">
          {(part.items?.length ? part.items : [part.text]).map((cell, at) => (
            <span key={at}>{cell}</span>
          ))}
        </div>
      );
    case "input":
    case "field":
      return <InputPart part={part} />;
    default:
      return <PressPart part={part} />;
  }
}

function PressPart({ part }: Readonly<{ part: Part }>) {
  switch (part.type) {
    case "checkbox":
    case "toggle":
      return <Flip part={part} />;
    case "button":
      return (
        <span
          className={cn(
            "rounded-lg px-3 py-1.5 text-center font-semibold",
            TONES[part.tone ?? "primary"],
          )}
        >
          {part.text}
        </span>
      );
    case "badge":
      return <Badge tone={part.tone} text={part.text} />;
    case "divider":
      return <hr className="m-0 border-border" />;
    case "nav":
      return (
        <div className="-mx-3 -mb-3 mt-auto flex justify-around border-t border-border px-2 pt-1.5 pb-2">
          {(part.items ?? []).map((item, at) => (
            <span
              key={at}
              className={cn(
                "grid justify-items-center gap-0.5 text-[9.5px]",
                at === (part.active ?? 0)
                  ? "text-primary"
                  : "text-muted-foreground",
              )}
            >
              <span className="size-3 rounded-[4px] bg-current opacity-70" />
              {item}
            </span>
          ))}
        </div>
      );
    default:
      return <span className="text-muted-foreground">{part.text}</span>;
  }
}
