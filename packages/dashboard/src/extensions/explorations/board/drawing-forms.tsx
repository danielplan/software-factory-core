// The forms of a drawing that need more than a few lines (drawing-node.tsx
// draws the rest): rules with their open cases, a screen of parts, before
// and after, the data kept, and a play-through a step at a time.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { OpenSpot } from "./drawing-spots";

import type { Thing } from "./nodes";

type Drawing = Extract<Thing, { kind: "drawing" }>["drawing"];

export function Rules({
  rows,
}: Readonly<{ rows: Extract<Drawing, { form: "rules" }>["rows"] }>) {
  const t = useTranslation().t;
  return (
    <table className="w-full border-collapse text-[12.5px] leading-snug">
      <thead>
        <tr className="text-left text-[11.5px] text-faint">
          <th className="border-b border-line-soft px-1.5 py-1 font-semibold">
            {t("sketch.when")}
          </th>
          <th className="border-b border-line-soft px-1.5 py-1 font-semibold">
            {t("sketch.then")}
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row, at) => (
          <tr key={at}>
            <td className="border-b border-line-soft px-1.5 py-1 align-top">
              {row.when}
            </td>
            <td className="border-b border-line-soft px-1.5 py-1 align-top">
              {row.then}
              {row.open ? (
                <OpenSpot open={row.open} />
              ) : (
                !row.then && (
                  <span className="rounded-[6px] border border-dashed border-blue/40 bg-tint px-1.5 py-0.5 text-[11.5px] font-medium text-blue">
                    {t("sketch.open")}
                  </span>
                )
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// The words someone else reads, as they would see them: a text message in
// a bubble, or an email with its lines on top.
export function MessageSketch({
  drawing,
}: Readonly<{ drawing: Extract<Drawing, { form: "message" }> }>) {
  const t = useTranslation().t;
  if (/text|sms|whatsapp|message|chat/i.test(drawing.channel))
    return (
      <div className="mx-auto grid w-[240px] gap-2 rounded-[22px] border border-foreground/12 bg-ground p-3 text-[12px] leading-snug">
        <span className="text-center text-[10.5px] text-faint">
          {drawing.from ?? drawing.channel}
        </span>
        <span className="max-w-[85%] justify-self-start rounded-[16px] rounded-bl-[4px] bg-card px-3 py-2 whitespace-pre-wrap shadow-[0_1px_2px_rgb(20_24_36/0.06)]">
          {drawing.body}
        </span>
        <span className="text-center text-[10px] text-faint">
          <span className="mr-2 font-semibold">{drawing.channel}</span>
          {drawing.to}
        </span>
      </div>
    );
  return (
    <div className="grid overflow-hidden rounded-[10px] border border-foreground/12 bg-card text-[12px] leading-snug">
      <div className="grid gap-0.5 border-b border-line-soft bg-ground px-3 py-2 text-[11px] text-label">
        {drawing.from && <span>{t("sketch.from", { who: drawing.from })}</span>}
        <span>{t("sketch.to", { who: drawing.to })}</span>
        {drawing.subject && (
          <b className="pt-0.5 text-[12.5px] text-foreground">
            {drawing.subject}
          </b>
        )}
      </div>
      <span className="px-3 py-2.5 whitespace-pre-wrap">{drawing.body}</span>
    </div>
  );
}

export function BeforeAfter({
  drawing,
}: Readonly<{ drawing: Extract<Drawing, { form: "before-after" }> }>) {
  const t = useTranslation().t;
  const side = (title: string, lines: string[], after: boolean) => (
    <div
      className={cn(
        "grid content-start gap-1 rounded-lg border p-2 text-[12.5px] leading-snug",
        after ? "border-blue/40" : "border-line-soft",
      )}
    >
      <b className={after ? "text-blue" : "text-faint"}>{title}</b>
      {lines.map((one, at) => (
        <span key={at}>{one}</span>
      ))}
    </div>
  );
  return (
    <div className="grid grid-cols-2 gap-2">
      {side(t("sketch.before"), drawing.before, false)}
      {side(t("sketch.after"), drawing.after, true)}
    </div>
  );
}

export function Kept({
  drawing,
}: Readonly<{ drawing: Extract<Drawing, { form: "data" }> }>) {
  const t = useTranslation().t;
  return (
    <div className="flex flex-wrap gap-2">
      {drawing.things.map((one, at) => (
        <div
          key={at}
          className="grid min-w-[120px] flex-1 content-start gap-0.5 rounded-lg border border-line-soft p-2 text-[12.5px]"
        >
          <b>{one.name}</b>
          {one.fields.map((field, k) => (
            <span key={k} className={cn(field.new && "text-blue")}>
              {field.name}
              {field.new ? ` (${t("sketch.new")})` : ""}
            </span>
          ))}
        </div>
      ))}
    </div>
  );
}

// Doodle plays the app: a step at a time, the team clicks a choice to go on.
export function Play({
  steps,
}: Readonly<{ steps: Extract<Drawing, { form: "play" }>["steps"] }>) {
  const t = useTranslation().t;
  const [at, setAt] = useState(0);
  const step = steps[Math.min(at, steps.length - 1)];
  if (!step) return null;
  const last = at >= steps.length - 1;
  return (
    <div className="nodrag grid gap-2 text-[12.5px]">
      <span className="text-[11.5px] text-faint">
        {t("sketch.step", { at: at + 1, of: steps.length })}
        <span className="ml-2 font-medium text-muted-foreground">
          {step.scene}
        </span>
      </span>
      <div className="rounded-lg bg-wash px-2.5 py-2 leading-snug">
        {step.says}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {!last &&
          (step.choices.length ? step.choices : [t("sketch.next")]).map(
            (choice) => (
              <button
                key={choice}
                type="button"
                className="rounded-full border border-blue/40 px-2.5 py-1 text-blue hover:bg-blue/5"
                onClick={() => {
                  setAt(at + 1);
                }}
              >
                {choice}
              </button>
            ),
          )}
        {at > 0 && (
          <button
            type="button"
            className="rounded-full border border-line-soft px-2.5 py-1 text-faint hover:text-foreground"
            onClick={() => {
              setAt(last ? 0 : at - 1);
            }}
          >
            {last ? t("sketch.again") : t("sketch.back")}
          </button>
        )}
      </div>
    </div>
  );
}
