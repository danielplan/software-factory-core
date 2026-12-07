// What Sieve made of the new signals, as the agreed sketch draws it: what
// was done already (Done, with links), Sieve's line, and one card per
// thing, the most urgent first: its kind, what the signals share, one line
// (why it is clear, the question to decide, or why later), the signals as
// quotes, whose test it was, the ⋯ menu and one button. Only the first
// thing's button is dark.

import { Link } from "react-router";
import { useState } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";

import { messageOf, post, type SignalRow } from "@/api/client";
import type { SortDone, SortGroup, SortingView } from "@/api/schemas/signals";
import { cn } from "@/lib/utils";

import { Icon, PersonaOf, PillButton, SieveFace } from "./sieve-bits";
import { type MenuAct, ThingMenu } from "./sieve-menu";

const KIND_COLOUR: Record<SortGroup["kind"], string> = {
  handoff: "text-[#0f8f80]",
  explore: "text-merged",
  later: "text-[#8a91a3]",
};

export function Things({
  sorting,
  byId,
  onSaid,
}: Readonly<{
  sorting: SortingView;
  byId: Map<string, SignalRow>;
  onSaid: (said: string) => void;
}>) {
  const t = useTranslation().t;
  const { groups } = sorting;
  const signals = groups.reduce((all, one) => all + one.signals.length, 0);
  const first = groups.findIndex((one) => one.kind !== "later");
  return (
    <>
      <DoneLine done={sorting.done} />
      {groups.length === 0 ? (
        <p className="py-10 text-center text-muted-foreground">
          {t("signals.sieve.allDone")}
        </p>
      ) : (
        <>
          <div className="mb-4 flex items-start gap-3">
            <SieveFace />
            <p className="mt-1 mb-0 text-[14px] text-[#3a4050]">
              <b className="font-semibold text-foreground">
                {t("signals.sieve.name")}
              </b>
              {" · "}
              {t("signals.sieve.found", {
                things: t("signals.sieve.things", { count: groups.length }),
                signals: t("signals.sieve.signals", { count: signals }),
              })}
            </p>
          </div>
          <div className="grid gap-3">
            {groups.map((group, index) => (
              <Thing
                key={group.id}
                group={group}
                byId={byId}
                dark={index === first}
                planning={sorting.planning.includes(group.id)}
                onSaid={onSaid}
              />
            ))}
          </div>
        </>
      )}
    </>
  );
}

// The title's first words, for the Done line.
const short = (title: string) => `${title.split(" ").slice(0, 4).join(" ")}…`;

function DoneOne({ one }: Readonly<{ one: SortDone }>) {
  const t = useTranslation().t;
  const id = one.id ?? "";
  const to = one.did === "exploration" ? `/explore/${id}` : "/build";
  const link = (
    <Link to={to} className="text-blue no-underline">
      {id}
    </Link>
  );
  if (one.did === "added")
    return (
      <span>
        {t("signals.sieve.addedTo")} {link}
      </span>
    );
  if (one.did === "dismissed")
    return (
      <span>
        {t("signals.sieve.dismissed")} {short(one.title)}
      </span>
    );
  return (
    <span>
      {link} {short(one.title)}
    </span>
  );
}

function DoneLine({ done }: Readonly<{ done: SortDone[] }>) {
  const t = useTranslation().t;
  if (done.length === 0) return null;
  return (
    <div className="mb-[14px] flex flex-wrap items-start gap-2 rounded-[12px] border border-border bg-panel px-[14px] py-2.5 text-[13px] text-[#3a4050]">
      <b className="font-semibold text-foreground">{t("signals.sieve.done")}</b>
      {done.map((one, index) => (
        <span key={`${one.did}-${one.id ?? ""}-${String(index)}`}>
          {index > 0 && " · "}
          <DoneOne one={one} />
        </span>
      ))}
    </div>
  );
}

// The thing's one line, by its kind and where Bolt's plan is.
function whyOf(group: SortGroup, planning: boolean, t: TFunction): string {
  if (group.kind === "explore")
    return group.moved
      ? group.why
      : t("signals.sieve.toDecide", { question: group.why });
  if (group.kind === "later")
    return group.moved ? t("signals.sieve.keptLater") : group.why;
  if (group.card !== null)
    return t("signals.sieve.plannedThere", { why: group.why });
  if (planning) return t("signals.sieve.planning");
  if (!group.plan) return group.why;
  return group.moved
    ? t("signals.sieve.planReady")
    : t("signals.sieve.hasPlan", { why: group.why });
}

// Whose test it was, or where the signals came from.
function fromOf(first: SignalRow | undefined, t: TFunction): string {
  if (first?.personaName)
    return t("signals.sieve.test", { name: first.personaName });
  return first ? t(`words.sources.${first.source}`) : "";
}

function Thing({
  group,
  byId,
  dark,
  planning,
  onSaid,
}: Readonly<{
  group: SortGroup;
  byId: Map<string, SignalRow>;
  dark: boolean;
  planning: boolean;
  onSaid: (said: string) => void;
}>) {
  const t = useTranslation().t;
  const signals = group.signals.flatMap((id) => byId.get(id) ?? []);
  const [first] = signals;
  return (
    <article
      aria-label={group.title}
      className="animate-thing-in rounded-[16px] border border-border bg-panel px-5 pt-[18px] pb-4"
    >
      <div
        className={cn(
          "mb-1.5 flex items-center gap-1.5 text-[12.5px] font-semibold",
          KIND_COLOUR[group.kind],
        )}
      >
        <Icon name={group.kind} />
        {t(`signals.sieve.kind.${group.kind}`)}
      </div>
      <h2 className="m-0 text-[16px] leading-[1.35] font-semibold tracking-[-0.005em]">
        {group.title}
      </h2>
      <p className="mt-1 mb-0 text-[13.5px] text-muted-foreground">
        {whyOf(group, planning, t)}
      </p>
      <Quotes signals={signals} />
      <div className="mt-[14px] flex items-center gap-2.5">
        <span className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
          <PersonaOf signal={first} small />
          {fromOf(first, t)}
        </span>
        <ThingActions
          group={group}
          dark={dark}
          planning={planning}
          onSaid={onSaid}
        />
      </div>
    </article>
  );
}

function Quotes({ signals }: Readonly<{ signals: SignalRow[] }>) {
  const t = useTranslation().t;
  return (
    <div className="mt-[14px] rounded-[12px] bg-surface px-[14px] py-1">
      {signals.map((signal) => (
        <div
          key={signal.id}
          className="flex gap-2.5 py-2.5 [&+&]:border-t [&+&]:border-[#eceef4]"
        >
          <span className="flex-1 text-[13.5px] leading-[1.45] text-[#3a4050]">
            “{signal.text}”
            <span className="mt-0.5 block text-[12px] text-faint">
              {signal.step
                ? t("signals.sieve.quoteStep", {
                    type: t(`signals.sieve.types.${signal.type}`),
                    number: signal.step.number,
                  })
                : t(`signals.sieve.types.${signal.type}`)}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}

// What a thing's button and menu do, in words for the toast when it
// failed.
function useThingAct(group: SortGroup, onSaid: (said: string) => void) {
  const [busy, setBusy] = useState(false);
  const act = (route: string, body: Record<string, unknown> = {}) => {
    setBusy(true);
    post(`/api/kobble/signals/group/${route}`, {
      group: group.id,
      ...body,
    }).then(
      () => {
        setBusy(false);
      },
      (error: unknown) => {
        setBusy(false);
        onSaid(messageOf(error));
      },
    );
  };
  const pick = (what: MenuAct) => {
    if (what === "dismiss") act("dismiss");
    else act("move", { kind: what });
  };
  return { busy, act, pick };
}

// The one button: Hand off, Add to #N (the open card it is the same as), or
// Explore.
function buttonWords(group: SortGroup, t: TFunction): string {
  if (group.kind !== "handoff") return t("signals.sieve.explore");
  return group.card === null
    ? t("signals.sieve.handOff")
    : t("signals.sieve.addTo", { number: group.card });
}

function ThingActions({
  group,
  dark,
  planning,
  onSaid,
}: Readonly<{
  group: SortGroup;
  dark: boolean;
  planning: boolean;
  onSaid: (said: string) => void;
}>) {
  const t = useTranslation().t;
  const { busy, act, pick } = useThingAct(group, onSaid);
  const words = buttonWords(group, t);
  return (
    <span className="relative ml-auto flex items-center gap-1.5">
      <ThingMenu kind={group.kind} disabled={busy} onPick={pick} />
      {group.kind !== "later" && (
        <PillButton
          dark={dark}
          busy={busy}
          disabled={busy || planning}
          onClick={() => {
            act(group.kind);
          }}
        >
          {words}
        </PillButton>
      )}
    </span>
  );
}
