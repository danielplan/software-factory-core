// A thing opened in place: what it says about itself (thing-about.tsx),
// what was said (the quotes), what Sieve proposes
// (merge, split or rename, each with Yes and No: nothing changes until the
// team says Yes), and the things to do with it: Hand off (or Add to #N),
// Explore, Dismiss.

import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";

import type { SignalRow } from "@/api/client";
import type { SortGroup } from "@/api/schemas/signals";
import { issueWords } from "@/lib/signals-view";

import { BacklogFrom, PillButton } from "./sieve-bits";
import { ThingMenu } from "./sieve-menu";
import { PlanLines, WhoSaid } from "./thing-about";
import type { ThingActing } from "./use-thing-act";

// What the thing says about itself, by its kind and where Bolt's plan is:
// who said it (to explore), the card it is already on, Bolt planning it, the
// plan's lines, or Sieve's one line when there is no plan.
function About({
  group,
  signals,
  planning,
}: Readonly<{ group: SortGroup; signals: SignalRow[]; planning: boolean }>) {
  const t = useTranslation().t;
  const line = "m-0 text-[13.5px] text-muted-foreground";
  if (group.kind === "explore") return <WhoSaid signals={signals} />;
  if (group.card !== null)
    return (
      <p className={line}>
        {t("signals.sieve.alreadyOn", { number: group.card })}
      </p>
    );
  if (planning) return <p className={line}>{t("signals.sieve.planning")}</p>;
  if (!group.plan) return <p className={line}>{group.why}</p>;
  return <PlanLines plan={group.plan} />;
}

// The one button: Hand off, Add to #N (the open card it is the same as), or
// Explore.
export function buttonWords(group: SortGroup, t: TFunction): string {
  if (group.kind !== "handoff") return t("signals.sieve.explore");
  return group.card === null
    ? t("signals.sieve.handOff")
    : t("signals.sieve.addTo", { number: group.card });
}

export function ThingOpen({
  group,
  signals,
  planning,
  acting,
}: Readonly<{
  group: SortGroup;
  signals: SignalRow[];
  planning: boolean;
  // The row's own (use-thing-act.ts), so one press at a time and the whole
  // row slides away.
  acting: ThingActing;
}>) {
  const t = useTranslation().t;
  const { busy, act, pick, answer } = acting;
  return (
    <div className="border-t border-line-soft px-4 pt-3 pb-3.5">
      <About group={group} signals={signals} planning={planning} />
      <Quotes signals={signals} fresh={group.fresh} />
      {group.proposals.map((one) => (
        <div
          key={one.id}
          className="mt-3 flex flex-wrap items-center gap-2.5 rounded-[12px] bg-wash px-[14px] py-2.5 text-[13.5px]"
        >
          <span className="min-w-0 flex-1">
            <b className="font-semibold">
              {t(`signals.sieve.proposal.${one.act}`, {
                title: one.title ?? "",
                count: one.signals.length,
              })}
            </b>{" "}
            <span className="text-muted-foreground">{one.why}</span>
          </span>
          <PillButton
            tone="grey"
            disabled={busy}
            onClick={() => {
              answer(one.id, true);
            }}
          >
            {t("signals.sieve.yes")}
          </PillButton>
          <PillButton
            tone="outline"
            disabled={busy}
            onClick={() => {
              answer(one.id, false);
            }}
          >
            {t("signals.sieve.no")}
          </PillButton>
        </div>
      ))}
      <div className="mt-[14px] flex items-center gap-2">
        <span className="relative ml-auto flex items-center gap-1.5">
          <ThingMenu kind={group.kind} disabled={busy} onPick={pick} />
          <PillButton
            tone={group.kind === "handoff" ? "grey" : "outline"}
            busy={busy}
            disabled={busy || planning}
            onClick={() => {
              act(group.kind);
            }}
          >
            {buttonWords(group, t)}
          </PillButton>
        </span>
      </div>
    </div>
  );
}

function Quotes({
  signals,
  fresh,
}: Readonly<{ signals: SignalRow[]; fresh: string[] }>) {
  const t = useTranslation().t;
  return (
    <div className="mt-3 rounded-[12px] bg-surface px-[14px] py-1">
      {signals.map((signal) => (
        <div
          key={signal.id}
          className="flex gap-2.5 py-2.5 [&+&]:border-t [&+&]:border-[#eceef4]"
        >
          <span className="flex-1 text-[13.5px] leading-[1.45] text-[#3a4050]">
            “{issueWords(signal)?.title ?? signal.text}”
            <span className="mt-0.5 block text-[12px] text-faint">
              {signal.issue && (
                <>
                  <BacklogFrom signal={{ ...signal, issue: signal.issue }} />
                  {" · "}
                </>
              )}
              {signal.step
                ? t("signals.sieve.quoteStep", {
                    type: t(`signals.sieve.types.${signal.type}`),
                    number: signal.step.number,
                  })
                : t(`signals.sieve.types.${signal.type}`)}
              {fresh.includes(signal.id) && (
                <span className="font-medium text-blue">
                  {" · "}
                  {t("signals.sieve.quoteNew")}
                </span>
              )}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}
