// Sieve's suggestions, above the new signals: the groups that belong
// together, the first to take on at the top, each with what Sieve suggests
// (Fix with one card, Explore, Dismiss, Wait) as its dark button and the
// others beside it, plus Not now. Sieve only suggests; nothing happens
// until someone presses. While Sieve sorts, it says so; new signals no sort
// saw yet can be sorted from here, and everything sorted again.

import { Link } from "react-router";
import { useState } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";

import { messageOf, post, type SignalRow } from "@/api/client";
import type { SortGroup, SortingView } from "@/api/schemas/signals";
import { KoboldHead } from "@/components/kobold-face";
import { Markdown } from "@/components/markdown";
import { CARD, TypeChip } from "@/components/page-bits";
import { Button } from "@/components/ui/button";
import { KOBOLDS } from "@/lib/kobolds";
import { cn } from "@/lib/utils";

import { FixDialog } from "./fix-dialog";
import { signalPath } from "./signal-list";

const sieve = KOBOLDS.find((kobold) => kobold.id === "sorter");

const LINE = "border-t border-border-soft px-5 py-3 text-[13px]";

type GroupAct = "explore" | "dismiss" | "later";

// Whether there is anything to show: a sort going on, suggestions, signals
// not sorted yet, or why the last sort failed.
const hasAny = (sorting: SortingView) =>
  sorting.sorting ||
  sorting.groups.length > 0 ||
  sorting.unsorted > 0 ||
  sorting.problem !== null;

export function Suggestions({
  sorting,
  signals,
  onSaid,
}: Readonly<{
  sorting: SortingView;
  signals: SignalRow[];
  onSaid: (said: string) => void;
}>) {
  const t = useTranslation().t;
  if (!hasAny(sorting)) return null;
  const byId = new Map(signals.map((one) => [one.id, one]));
  return (
    <section aria-label={t("signals.sieve.title")} className={cn(CARD, "grid")}>
      <SieveHead sorting={sorting} count={signals.length} onSaid={onSaid} />
      {sorting.problem && (
        <p role="alert" className={cn(LINE, "text-destructive")}>
          {t("signals.sieve.failed")}: {sorting.problem}
        </p>
      )}
      {!sorting.sorting && sorting.unsorted > 0 && (
        <p className={cn(LINE, "text-foreground-2")}>
          {t("signals.sieve.unsorted", { count: sorting.unsorted })}
        </p>
      )}
      {sorting.groups.map((group) => (
        <Group
          key={group.id}
          group={group}
          signals={group.signals.flatMap((id) => byId.get(id) ?? [])}
          onSaid={onSaid}
        />
      ))}
    </section>
  );
}

// Sieve's face (awake while it sorts), what it is doing, and Sort again.
function SieveHead({
  sorting,
  count,
  onSaid,
}: Readonly<{
  sorting: SortingView;
  count: number;
  onSaid: (said: string) => void;
}>) {
  const t = useTranslation().t;
  const sort = () =>
    post("/api/kobble/signals/sort", {}).catch((error: unknown) => {
      onSaid(messageOf(error));
    });
  const before = sorting.groups.length > 0 || sorting.at !== null;
  return (
    <header className="flex items-start gap-3 px-5 py-4">
      <KoboldHead
        size={34}
        hat={sieve?.hat}
        color={sieve?.color}
        asleep={!sorting.sorting}
      />
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="font-semibold">{t("signals.sieve.title")}</span>
        <span
          aria-live="polite"
          className="text-[12.5px] text-muted-foreground"
        >
          {sorting.sorting
            ? t("signals.sieve.sorting", { count })
            : t("signals.sieve.lead")}
        </span>
      </span>
      {!sorting.sorting && (
        <Button variant="ring" size="pill-sm" onClick={sort}>
          {before ? t("signals.sieve.sortAgain") : t("signals.sieve.sortNow")}
        </Button>
      )}
    </header>
  );
}

// One suggestion: what Sieve suggests, what the signals share and why, the
// signals themselves (each opens the signal), and the buttons.
function Group({
  group,
  signals,
  onSaid,
}: Readonly<{
  group: SortGroup;
  signals: SignalRow[];
  onSaid: (said: string) => void;
}>) {
  const t = useTranslation().t;
  return (
    <article
      aria-label={t("signals.sieve.group", { title: group.title })}
      className="grid gap-2.5 border-t border-border-soft px-5 py-4"
    >
      <span className="text-[12px] font-medium text-muted-foreground">
        {t("signals.sieve.suggests", {
          what: t(`signals.sieve.suggest.${group.suggest}`),
        })}
      </span>
      <span className="grid gap-0.5">
        <span className="font-semibold">{group.title}</span>
        <span className="text-[13px] text-foreground-2">{group.why}</span>
      </span>
      <ul className="grid gap-1">
        {signals.map((signal) => (
          <li key={signal.id}>
            <Link
              to={signalPath(signal.id)}
              className="flex items-start gap-2.5 rounded-lg px-2 py-1.5 text-[13px] hover:bg-surface"
            >
              <TypeChip type={signal.type} />
              <span className="line-clamp-2 min-w-0 flex-1 text-foreground-2">
                <Markdown text={signal.text} inline />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <GroupButtons group={group} onSaid={onSaid} />
    </article>
  );
}

// Fix (Bolt's plan for the whole group, one card), Explore or Add to,
// Dismiss, and Not now; the one Sieve suggests is dark.
function GroupButtons({
  group,
  onSaid,
}: Readonly<{ group: SortGroup; onSaid: (said: string) => void }>) {
  const t = useTranslation().t;
  const [fixing, setFixing] = useState(false);
  const [busy, setBusy] = useState<GroupAct | null>(null);
  const act = (what: GroupAct) => {
    setBusy(what);
    post(`/api/kobble/signals/group/${what}`, { group: group.id }).then(
      (answer) => {
        setBusy(null);
        onSaid(saidAfter(what, group, answer, t));
      },
      (error: unknown) => {
        setBusy(null);
        onSaid(messageOf(error));
      },
    );
  };
  const button = (what: "fix" | GroupAct, words: string, dark: boolean) => (
    <Button
      variant={dark ? "default" : "ring"}
      size="pill-sm"
      busy={busy === what}
      disabled={busy !== null}
      className={cn(what === "later" && "ml-auto")}
      onClick={() => {
        if (what === "fix") setFixing(true);
        else act(what);
      }}
    >
      {words}
    </Button>
  );
  const exploreWords = group.exploration
    ? t("signals.sieve.addTo", { id: group.exploration })
    : t("signals.sieve.explore");
  return (
    <div className="flex flex-wrap gap-2">
      {button("fix", t("signals.sieve.fix"), group.suggest === "fix")}
      {button("explore", exploreWords, group.suggest === "explore")}
      {button(
        "dismiss",
        t("signals.sieve.dismiss"),
        group.suggest === "dismiss",
      )}
      {button("later", t("signals.sieve.later"), group.suggest === "wait")}
      {fixing && (
        <FixDialog
          ids={group.signals}
          text={group.title}
          onClose={setFixing}
          onDone={(said) => {
            setFixing(false);
            onSaid(said);
          }}
          onFailed={onSaid}
        />
      )}
    </div>
  );
}

// What a group's button did, in words.
function saidAfter(
  what: GroupAct,
  group: SortGroup,
  answer: unknown,
  t: TFunction,
): string {
  if (what === "dismiss") return t("words.done.dismissed");
  if (what === "later") return t("signals.sieve.setAside");
  const { exploration } = answer as { exploration: { id: string } };
  return group.exploration
    ? t("words.done.added", { id: exploration.id })
    : t("words.done.waiting", { id: exploration.id });
}
