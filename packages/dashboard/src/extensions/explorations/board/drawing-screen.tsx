// A UI sketch on the board: one screen in a phone or a browser frame, drawn
// from a few named parts (a header, tabs, cards, items, inputs, buttons, the
// bottom navigation …), or a few screens in a row with what takes you from
// one to the next. Calm greys and one blue, so it reads as a sketch of the
// screen, not the finished app.

import { Check, ChevronRight, ImageIcon } from "lucide-react";

import { cn } from "@/lib/utils";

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

export function ScreenSketch({ screen }: Readonly<{ screen: OneScreen }>) {
  const desktop = screen.device === "desktop";
  return (
    <figure
      aria-label={screen.screen}
      className={cn(
        "m-0 flex flex-col overflow-hidden border border-foreground/12 bg-card text-foreground shadow-[0_1px_2px_rgb(20_24_36/0.05)]",
        desktop
          ? "w-full rounded-[10px]"
          : "mx-auto min-h-[340px] w-[220px] rounded-[26px]",
      )}
    >
      {desktop ? (
        <div className="flex items-center gap-1.5 border-b border-line-soft bg-ground px-2.5 py-1.5">
          <span className="size-2 rounded-full bg-line-soft" />
          <span className="size-2 rounded-full bg-line-soft" />
          <span className="size-2 rounded-full bg-line-soft" />
          <span className="ml-2 flex-1 truncate rounded bg-card px-2 py-0.5 text-[10.5px] text-faint">
            {screen.screen}
          </span>
        </div>
      ) : (
        <div className="flex justify-center pt-2 pb-1">
          <span className="h-1.5 w-12 rounded-full bg-line-soft" />
        </div>
      )}
      <div className="flex flex-1 flex-col gap-2 px-3 pt-1 pb-3 text-[11.5px] leading-snug">
        {screen.parts.map((part, at) => (
          <ScreenPart key={at} part={part} />
        ))}
      </div>
      {!desktop && (
        <span className="pb-1.5 text-center text-[10px] text-faint">
          {screen.screen}
        </span>
      )}
    </figure>
  );
}

// How wide a screen's column is in a row: a phone, or a computer screen.
export const phoneWidth = 220;
export const desktopWidth = 300;

// A few screens in a row, the step between each pair on its arrow, each on
// the device it says (the product's: a computer for a web app).
export function ScreensFlow({
  screens,
}: Readonly<{
  screens: (OneScreen & { then?: string })[];
}>) {
  return (
    <div className="flex items-start gap-1">
      {screens.map((screen, at) => (
        <div key={at} className="flex items-start gap-1">
          <div
            className="shrink-0"
            style={{
              width: screen.device === "desktop" ? desktopWidth : phoneWidth,
            }}
          >
            <ScreenSketch screen={screen} />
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
  );
}

function ScreenPart({ part }: Readonly<{ part: Part }>) {
  switch (part.type) {
    case "header":
      return (
        <div className="-mx-3 flex items-center justify-between border-b border-line-soft px-3 pb-2">
          <b className="text-[13.5px]">{part.text}</b>
          {part.meta && (
            <span className="text-[11px] font-medium text-blue">
              {part.meta}
            </span>
          )}
        </div>
      );
    case "tabs":
      return (
        <div className="flex gap-3 border-b border-line-soft">
          {(part.items ?? []).map((tab, at) => (
            <span
              key={at}
              className={cn(
                "-mb-px pb-1",
                at === (part.active ?? 0)
                  ? "border-b-2 border-blue font-semibold text-blue"
                  : "text-faint",
              )}
            >
              {tab}
            </span>
          ))}
        </div>
      );
    case "search":
      return <SearchPart text={part.text} />;
    case "open":
      return <OpenSpot open={part.open} fallback={part.text} />;
    case "heading":
      return <b className="text-[15px] leading-tight">{part.text}</b>;
    case "stat":
      return (
        <div className="grid">
          <span className="text-[10.5px] text-faint">{part.label}</span>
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
        <div className="grid aspect-[16/9] place-items-center rounded-lg bg-ground text-[10.5px] text-faint">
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
        <div className="grid gap-0.5 rounded-lg border border-line-soft p-2.5 shadow-[0_1px_2px_rgb(20_24_36/0.05)]">
          <b className="text-[12px]">{part.text}</b>
          {part.meta && <span className="text-faint">{part.meta}</span>}
        </div>
      );
    case "item":
      return <ItemPart part={part} />;
    case "list":
      return (
        <div className="grid">
          {part.text && <b className="pb-1 text-[11px]">{part.text}</b>}
          {(part.items ?? []).map((item, at) => (
            <span key={at} className="border-b border-line-soft py-1">
              {item}
            </span>
          ))}
        </div>
      );
    case "row":
      return (
        <div className="flex justify-between gap-2 border-b border-line-soft pb-1">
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
      return (
        <span className="flex items-center gap-2">
          <span
            className={cn(
              "grid size-3.5 place-items-center rounded-[4px] border",
              part.checked
                ? "border-blue bg-blue text-white"
                : "border-foreground/25",
            )}
          >
            {part.checked && <Check aria-hidden className="size-2.5" />}
          </span>
          {part.text}
        </span>
      );
    case "toggle":
      return (
        <span className="flex items-center justify-between gap-2">
          {part.text}
          <span
            className={cn(
              "flex h-4 w-7 items-center rounded-full p-0.5",
              part.checked === false ? "bg-line-soft" : "justify-end bg-blue",
            )}
          >
            <span className="size-3 rounded-full bg-card" />
          </span>
        </span>
      );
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
      return <hr className="m-0 border-line-soft" />;
    case "nav":
      return (
        <div className="-mx-3 -mb-3 mt-auto flex justify-around border-t border-line-soft px-2 pt-1.5 pb-2">
          {(part.items ?? []).map((item, at) => (
            <span
              key={at}
              className={cn(
                "grid justify-items-center gap-0.5 text-[9.5px]",
                at === (part.active ?? 0) ? "text-blue" : "text-faint",
              )}
            >
              <span className="size-3 rounded-[4px] bg-current opacity-70" />
              {item}
            </span>
          ))}
        </div>
      );
    default:
      return <span className="text-label">{part.text}</span>;
  }
}
