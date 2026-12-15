// What they'll get, drawn (after Doodle's readiness check): each journey as
// a short line of numbered steps with what the step needs under it, and
// what was settled along the way. Under the card's lines in the chat.

import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { Drawn } from "./ready-drawn";

export function ReadyJourneys({ drawn }: Readonly<{ drawn: Drawn }>) {
  const t = useTranslation().t;
  return (
    <div className="mt-2.5 grid gap-2">
      {drawn.journeys.map((journey) => (
        <section
          key={journey.name}
          aria-label={journey.name}
          className="grid gap-1.5 rounded-[10px] bg-card px-3 py-2.5 shadow-[0_0_0_1px_#e5e7eb]"
        >
          <h4 className="text-[12.5px] leading-snug font-semibold text-[#0a0a0a]">
            {journey.name}
          </h4>
          <ol className="grid">
            {journey.steps.map((step, at) => (
              <li
                key={step.step}
                className="relative grid grid-cols-[20px_1fr] gap-x-2 pb-2 last:pb-0"
              >
                {at < journey.steps.length - 1 && (
                  <span
                    aria-hidden
                    className="absolute top-[22px] bottom-0 left-[9.5px] w-px bg-[#dfe1fb]"
                  />
                )}
                <span
                  aria-hidden
                  className="mt-px grid size-5 place-items-center rounded-full bg-[#8b8ff026] text-[11px] font-semibold text-[#5b5fd6]"
                >
                  {at + 1}
                </span>
                <div className="grid min-w-0 gap-0.5">
                  <p className="text-[13px] leading-snug font-medium text-[#0a0a0a]">
                    {step.step}
                  </p>
                  {step.needs && (
                    <p className="flex flex-wrap items-baseline gap-1.5 text-[12px] leading-snug text-[#6b7280]">
                      <span className="rounded bg-[#f3f4f6] px-1.5 py-px text-[10.5px] font-semibold tracking-wide text-[#374151] uppercase">
                        {t("chat.ask.needs")}
                      </span>
                      <span className="min-w-0 break-words">{step.needs}</span>
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
      {drawn.settled.length > 0 && (
        <section className="grid gap-1 px-0.5">
          <h4 className="text-[12px] font-medium text-[#5b5fd6]">
            {t("chat.ask.settled")}
          </h4>
          <ul className="grid gap-0.5">
            {drawn.settled.map((one) => (
              <li
                key={one}
                className="flex items-start gap-1.5 text-[12.5px] leading-snug text-[#374151]"
              >
                <Check
                  aria-hidden
                  className="mt-0.5 size-3.5 flex-none text-[#16a34a]"
                />
                <span className="min-w-0 break-words">{one}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
