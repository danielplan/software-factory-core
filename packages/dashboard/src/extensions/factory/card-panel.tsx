// A card opened beside the board. Its head: #number, the type chip, a status
// chip (the same short sign as on the board), a more menu (Delete card, two
// clicks) and close; the title below, then three tabs: Live (only while an
// agent works on the card, with a pulsing dot; the panel opens on it), Card
// (where it is, what needs the owner, the pull request, what it asks for)
// and Activity (its history; in Review with an open pull request the "ask for
// a change" box is fixed at its foot). GitHub is a link away. Esc or the
// backdrop closes it.

import { ArrowUpRight, X } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { queryClient, useRead } from "@/api/query";
import type { FactoryCard } from "@/api/schemas/factory";
import {
  type CardPanel as Panel,
  cardPanelSchema,
} from "@/api/schemas/factory";
import { type CardType, TypeMenu } from "@/components/card-type";

import type { Waiting } from "./answer-text";
import { CardMenu } from "./card-menu";
import { type Chip, chipOf } from "./card-chip";
import type { Place } from "./card-view";
import { Tabbed } from "./panel-tabs";
import { StatusSign } from "./status-sign";

// What the board knows of a card already (factory-page.tsx): the card itself
// (its title shows while its panel loads, its sign, where it came from and
// whose factory builds it), the column it is in, what the builder did on it
// so far, the question it waits on (the same one the box above the columns
// shows) and whether an agent works on it right now.
export type Known = {
  card: FactoryCard | null;
  place: Place | null;
  trace: string[];
  waiting: Waiting | null;
  working: boolean;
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
  const { panel, problem, pick, onSent } = usePanel(number);
  useCloseOnEscape(onClose);
  const chip = known.card ? chipOf(known.card, known.working, t) : null;
  const title = panel?.title ?? known.card?.title ?? null;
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
        className="relative flex h-full w-[460px] max-w-full animate-slide-in flex-col bg-card shadow-[-12px_0_40px_-16px_rgb(20_24_36/0.25)]"
      >
        <PanelTop
          number={number}
          site={site}
          panel={panel}
          title={title}
          problem={problem}
          chip={chip}
          pick={pick}
          onClose={onClose}
          onDelete={onDelete}
        />
        {panel ? (
          <Tabbed panel={panel} known={known} chip={chip} onSent={onSent} />
        ) : (
          !problem && <Loading />
        )}
      </aside>
    </div>
  );
}

// The head, the title and the problem to show, if any.
function PanelTop({
  number,
  site,
  panel,
  title,
  problem,
  chip,
  pick,
  onClose,
  onDelete,
}: Readonly<{
  number: number;
  site: string | null;
  panel: Panel | null | undefined;
  title: string | null;
  problem: string | null;
  chip: Chip | null;
  pick: (type: CardType | null) => void;
  onClose: () => void;
  onDelete: () => void;
}>) {
  return (
    <>
      <PanelHead
        number={number}
        away={site && panel?.url ? { url: panel.url, site } : null}
        onClose={onClose}
        chip={panel && <TypeMenu type={panel.type} onPick={pick} />}
        sign={chip && <StatusSign chip={chip} />}
        menu={
          panel && (
            <CardMenu
              number={number}
              building={panel.building}
              onDelete={onDelete}
            />
          )
        }
      />
      {title && (
        <h2 className="px-5 pt-4 text-base leading-snug font-semibold">
          {title}
        </h2>
      )}
      {problem && (
        <p className="px-5 pt-4 text-[13px] text-destructive">{problem}</p>
      )}
    </>
  );
}

// The card as the server tells it, a problem to show (reading it, or
// changing its type), the type picked (shown at once; the server's next
// answer confirms it) and what to call once an answer is on the card (read it
// again, so its bubble and the new status show).
function usePanel(number: number) {
  const path = `/api/kobble/factory/card?number=${String(number)}`;
  const read = useRead(path, cardPanelSchema);
  const panel = read.data;
  const [sendProblem, setProblem] = useState<string | null>(null);
  return {
    panel,
    problem: sendProblem ?? read.problem,
    pick: (type: CardType | null) => {
      if (!panel) return;
      queryClient.setQueryData([path], { ...panel, type });
      post("/api/kobble/factory/type", { number, type: type ?? "none" }).catch(
        (error: unknown) => {
          setProblem(messageOf(error));
        },
      );
    },
    onSent: () => {
      void queryClient.invalidateQueries({ queryKey: [path] });
    },
  };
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
  sign,
  menu,
  onClose,
}: Readonly<{
  number: number;
  away: { url: string; site: string } | null;
  chip: ReactNode;
  sign: ReactNode;
  menu: ReactNode;
  onClose: () => void;
}>) {
  const t = useTranslation().t;
  return (
    <header className="flex items-center gap-2 border-b border-border-soft px-5 py-3">
      <span className="text-[13px] text-muted-foreground">#{number}</span>
      {chip}
      {sign}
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
      {menu}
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

function Loading() {
  return (
    <div className="grid gap-3 p-5">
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
