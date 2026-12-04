// A choice answered with a number: its value, the slider (from stop to
// stop, or along the scale; amount-scale.ts), the marks under the track and
// what the value shown means, with the Recommended badge on the value the
// kobold recommends. Letting go of the slider keeps the answer.

import { Fragment, useState } from "react";
import { useTranslation } from "react-i18next";

import { Slider } from "@/components/ui/slider";

import {
  meaningOf,
  type Scale,
  sliderOf,
  startOf,
  ticksOf,
} from "./amount-scale";
import type { ThingNode } from "./nodes";
import { RecommendedBadge } from "./recommended-badge";

type Choice = Extract<ThingNode["data"]["thing"], { kind: "choice" }>;

export function Amount({
  thing,
  answer,
}: Readonly<{
  thing: Choice;
  answer: (given: { value: number }) => Promise<unknown>;
}>) {
  const t = useTranslation().t;
  const scale = thing.amount;
  const [moved, setMoved] = useState<number | null>(null);
  if (!scale) return null;
  const shown = moved ?? startOf(scale);
  const slider = sliderOf(scale);
  const meaning = meaningOf(scale, shown);
  const say = (value: number) =>
    t("explore.board.amount", { value, unit: scale.unit });
  return (
    <div className="grid gap-2 rounded-[10px] bg-ground px-3 pt-2.5 pb-3">
      <span className="flex flex-wrap items-center gap-2">
        <span className="text-lg font-semibold">{say(shown)}</span>
        {scale.recommended === shown && <RecommendedBadge />}
      </span>
      <Slider
        min={slider.min}
        max={slider.max}
        step={slider.step}
        value={[slider.at(shown)]}
        aria-label={thing.title}
        aria-valuetext={say(shown)}
        onValueChange={([at = slider.min]) => {
          setMoved(slider.value(at));
        }}
        onValueCommit={([at = slider.min]) => {
          const value = slider.value(at);
          if (value !== scale.value) void answer({ value });
        }}
      />
      <Ticks scale={scale} />
      {meaning && (
        <span className="text-[12px] leading-snug break-words text-muted-foreground">
          {meaning}
        </span>
      )}
    </div>
  );
}

// The marks under the track, each where it stands: a short tick and its
// value (when there is room for it). Inset by half the thumb, as the slider keeps its thumb inside.
function Ticks({ scale }: Readonly<{ scale: Scale }>) {
  const ticks = ticksOf(scale);
  if (ticks.length === 0) return null;
  return (
    <span aria-hidden className="relative mx-2 -mt-1 block h-7">
      {ticks.map((tick) => (
        <Fragment key={tick.at}>
          <span
            className="absolute top-0 h-1.5 w-px -translate-x-1/2 bg-foreground/25"
            style={{ left: `${String(tick.left)}%` }}
          />
          {tick.named && (
            <span
              className="absolute top-2 text-[11px] whitespace-nowrap text-muted-foreground"
              style={{
                left: `${String(tick.left)}%`,
                transform: `translateX(-${String(tick.left)}%)`,
              }}
            >
              {tick.at}
            </span>
          )}
        </Fragment>
      ))}
    </span>
  );
}
