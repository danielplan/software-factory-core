// A card opened beside the board, in a few clear parts: its head (number,
// type chip, title and one plain line saying where it is), what Needs you
// (only an open question, answered right here), what it asks for, and its
// History. GitHub is a link away. Esc or the backdrop closes it. A card not
// wanted any more is deleted at its foot, after a second click: closed as not
// planned and taken off the board.

import {
  ArrowUpRight,
  Bell,
  CircleCheck,
  FileText,
  GitPullRequest,
  Hammer,
  Hand,
  ListTodo,
  type LucideIcon,
  X,
} from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { queryClient, useRead } from "@/api/query";
import type { FactoryCard } from "@/api/schemas/factory";
import {
  type CardPanel as Panel,
  cardPanelSchema,
} from "@/api/schemas/factory";
import { Markdown } from "@/components/markdown";
import { cn } from "@/lib/utils";

import { type CardType, TypeMenu } from "@/components/card-type";
import type { Waiting } from "./answer-text";
import { Heading, History, ICON, STEP } from "./card-history";
import { openAsk, type Place, statusOf, type Where } from "./card-view";
import { CardControls } from "./card-controls";
import { DeleteCard } from "./delete-card";
import { PullRequest } from "./pull-request";
import { AskForm } from "./waiting-card";
import { ChangeBox } from "./change-box";
import { LineAndRun } from "./run-link";

// What the board knows of a card already (factory-page.tsx): its title,
// shown while its panel loads, the column it is in, what the builder did on
// it so far, the question it waits on (the same one the box above the columns
// shows) and whose factory builds it.
export type Known = {
  title: string | null;
  place: Place | null;
  trace: string[];
  waiting: Waiting | null;
  builtBy: FactoryCard["builtBy"];
};

export function CardPanel({
  number,
  site,
  known,
  onClose,
  onDelete,
}: Readonly<{
  number: number;
  // The site the board lives on (GitHub, Jira), where the card opens too;
  // none for a board kept on this computer.
  site: string | null;
  known: Known;
  onClose: () => void;
  onDelete: () => void;
}>) {
  const t = useTranslation().t;
  const path = `/api/kobble/factory/card?number=${String(number)}`;
  const read = useRead(path, cardPanelSchema);
  const panel = read.data;
  const [sendProblem, setProblem] = useState<string | null>(null);
  const problem = sendProblem ?? read.problem;
  useCloseOnEscape(onClose);
  const pick = (type: CardType | null) => {
    if (!panel) return;
    // Shown at once; the server's next answer confirms it.
    queryClient.setQueryData([path], { ...panel, type });
    post("/api/kobble/factory/type", { number, type: type ?? "none" }).catch(
      (error: unknown) => {
        setProblem(messageOf(error));
      },
    );
  };
  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <button
        type="button"
        aria-label={t("factory.panel.close")}
        className="absolute inset-0 bg-[rgb(20_24_36/0.18)]"
        onClick={onClose}
      />
      <aside
        aria-label={t("factory.panel.cardLabel", { number })}
        className="relative flex h-full w-[460px] max-w-full animate-slide-in flex-col overflow-y-auto bg-card shadow-[-12px_0_40px_-16px_rgb(20_24_36/0.25)]"
      >
        <PanelHead
          number={number}
          away={site && panel?.url ? { url: panel.url, site } : null}
          onClose={onClose}
          chip={panel && <TypeMenu type={panel.type} onPick={pick} />}
        />
        {problem && (
          <p className="px-5 pt-4 text-[13px] text-destructive">{problem}</p>
        )}
        {panel ? (
          <Body
            panel={panel}
            known={known}
            // The answer is on the card now: read it again, so its bubble
            // and the new status show.
            onSent={() => {
              void queryClient.invalidateQueries({ queryKey: [path] });
            }}
          />
        ) : (
          !problem && <Loading title={known.title} />
        )}
        {panel && (
          <DeleteCard
            number={number}
            building={panel.building}
            onDelete={onDelete}
          />
        )}
      </aside>
    </div>
  );
}

function useCloseOnEscape(onClose: () => void) {
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("keydown", close);
    };
  }, [onClose]);
}

function PanelHead({
  number,
  away,
  chip,
  onClose,
}: Readonly<{
  number: number;
  away: { url: string; site: string } | null;
  chip: ReactNode;
  onClose: () => void;
}>) {
  const t = useTranslation().t;
  return (
    <header className="flex items-center gap-2 border-b border-border-soft px-5 py-3.5">
      <span className="text-[13px] text-muted-foreground">#{number}</span>
      {chip}
      <span className="flex-1" />
      {away && (
        <a
          href={away.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary"
        >
          {t("factory.openOn", { site: away.site })}{" "}
          <ArrowUpRight className="size-3.5" aria-hidden />
        </a>
      )}
      <button
        type="button"
        aria-label={t("factory.panel.close")}
        className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-ground"
        onClick={onClose}
      >
        <X className="size-4" aria-hidden />
      </button>
    </header>
  );
}

function Loading({ title }: Readonly<{ title: string | null }>) {
  return (
    <div className="grid gap-3 p-5">
      {title && <h2 className="text-[17px] font-semibold">{title}</h2>}
      {[70, 40, 90].map((width) => (
        <span
          key={width}
          className="h-4 animate-pulse rounded bg-ground"
          style={{ width: `${String(width)}%` }}
        />
      ))}
    </div>
  );
}

// The icon for where the card is: building, waiting for you, ready for
// review, done (a hand for waiting; the bell is for the Needs you part).
const WHERE: Record<Where, LucideIcon> = {
  building: Hammer,
  asking: Hand,
  review: GitPullRequest,
  done: CircleCheck,
  other: ListTodo,
};

// The parts, top to bottom: the head (title and the one status line), what
// Needs you (only an open question), the pull request, what it asks for and
// the History.
function Body({
  panel,
  known,
  onSent,
}: Readonly<{
  panel: Panel;
  known: Known;
  onSent: () => void;
}>) {
  const t = useTranslation().t;
  const { place, trace, waiting, builtBy } = known;
  const open = openAsk(panel.said);
  const status = statusOf(
    {
      place,
      building: panel.building,
      planned: panel.plan !== null,
      said: panel.said,
      pause: panel.pause,
    },
    t,
  );
  const Where = WHERE[status.where];
  return (
    <div className="grid gap-6 px-5 py-5">
      <header className="grid gap-2.5">
        <h2 className="text-base leading-snug font-semibold">{panel.title}</h2>
        <p
          className={cn(
            STEP,
            "flex items-center gap-2 rounded-xl bg-ground px-3 py-2",
          )}
        >
          <Where aria-hidden className={ICON} />
          {status.words}
        </p>
        <CardControls panel={panel} builtBy={builtBy} onSent={onSent} />
        <LineAndRun
          number={panel.number}
          line={panel.line}
          ran={place !== null && place !== "todo"}
        />
      </header>
      {open && (
        <section
          aria-label={t("factory.panel.needsYou")}
          className="grid gap-3 rounded-xl border border-warning/40 bg-warning/[0.07] p-4"
        >
          <Heading icon={Bell}>{t("factory.panel.needsYou")}</Heading>
          {waiting ? (
            <AskForm waiting={waiting} onSent={onSent} />
          ) : (
            <div className={STEP}>
              <Markdown text={open.text} />
            </div>
          )}
        </section>
      )}
      <PullRequest panel={panel} onMerged={onSent} />
      {place === "review" && panel.pullRequest?.state === "OPEN" && (
        <ChangeBox number={panel.number} onSent={onSent} />
      )}
      {panel.about && (
        <section className="grid gap-2">
          <Heading icon={FileText}>{t("factory.panel.asksFor")}</Heading>
          <div className={STEP}>
            <Markdown text={panel.about} />
          </div>
          {panel.plan && <Plan text={panel.plan} />}
        </section>
      )}
      <History number={panel.number} said={panel.said} trace={trace} />
    </div>
  );
}

// The agreed plan, folded away under what the card asks for.
function Plan({ text }: Readonly<{ text: string }>) {
  const t = useTranslation().t;
  return (
    <details className="grid gap-2 text-xs text-faint">
      <summary className="cursor-pointer hover:text-foreground">
        {t("factory.panel.plan")}
      </summary>
      <div className={STEP}>
        <Markdown text={text} />
      </div>
    </details>
  );
}
