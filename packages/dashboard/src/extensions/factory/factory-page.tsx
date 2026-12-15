// Factory: the connected board, in four columns (To do, Building,
// Review, Done). Each card has its number and title, and either the
// exploration and prototype it was handed off from (it opens it) or a red
// Fix chip. The builder, which builds the cards in To do, has a quiet line
// and its switch in the header; "Read it again" reads the board now. Above
// the columns, what waits for the owner: the builder's questions, the keys
// the products need from the owner (Needs setup) and the cards it got stuck
// on (Stuck). Without a board, the page says so and
// leads to connecting one. "How it builds" in the header opens the build
// line the builder follows (/build/flow, flow-dialog.tsx).

import { Link } from "react-router";
import type { TFunction } from "i18next";
import { ArrowUpRight, LoaderCircle, Plug, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { type FactoryState, messageOf, post } from "@/api/client";
import { elsewhereOf } from "@/lib/board-place";
import { PageHead } from "@/components/layout/page-head";
import { ProblemBox } from "@/components/layout/problem-box";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { type Read, useRead } from "@/api/query";
import { type FactoryView, factoryViewSchema } from "@/api/schemas/factory";
import { cn } from "@/lib/utils";
import { CARD } from "@/components/page-bits";

import { OpenCard } from "./board-card";
import { Column } from "./board-column";
import { CardPanel, type Known } from "./card-panel";
import { HowItBuilds } from "./flow-dialog";
import { HoldLine } from "./hold-line";
import { useOpenCard } from "./linked-card";
import { SetupList } from "./setup-keys";
import { StuckList } from "./stuck-cards";
import { WaitingCards } from "./waiting-card";

export function FactoryPage({
  state,
  open: tab,
}: Readonly<{ state: FactoryState; open: string | null }>) {
  const t = useTranslation().t;
  const { data, problem } = useFactoryView(state);
  const [said, say] = useState<string | null>(null);
  const [open, setOpen] = useOpenCard();
  // Deleted cards leave the board at once; one GitHub refuses comes back.
  const [gone, setGone] = useState<number[]>([]);
  const remove = (number: number) => {
    setOpen(null);
    say(null);
    setGone((was) => [...was, number]);
    post("/api/kobble/factory/delete", { number }).then(
      () => {
        press("/api/work/refresh");
      },
      (error: unknown) => {
        setGone((was) => was.filter((one) => one !== number));
        say(messageOf(error));
      },
    );
  };
  const press = (path: string, body: object = {}) => {
    say(null);
    post(path, body).catch((error: unknown) => {
      say(messageOf(error));
    });
  };
  const away = elsewhereOf(state);
  const shown = problem ?? said ?? data?.problem ?? null;
  return (
    <>
      <PageHead
        title={t("shell.pages.build")}
        actions={
          <>
            <HowItBuilds state={state} open={tab === "flow"} />
            {data?.connected && (
              <Builder view={data} press={press} away={away} />
            )}
          </>
        }
      />
      {shown && <ProblemBox title={t("factory.didNotWork")} text={shown} />}
      <OpenCard value={setOpen}>
        {data && <Board view={without(data, gone)} products={state.products} />}
      </OpenCard>
      {open !== null && (
        <CardPanel
          number={open}
          site={away?.site ?? null}
          known={knownOf(data, open)}
          onClose={() => {
            setOpen(null);
          }}
          onDelete={() => {
            remove(open);
          }}
        />
      )}
    </>
  );
}

// What the board knows of a card already.
function knownOf(view: FactoryView | null | undefined, number: number): Known {
  const column = view?.columns.find((one) =>
    one.cards.some((card) => card.number === number),
  );
  const card = column?.cards.find((one) => one.number === number);
  return {
    title: card?.title ?? null,
    place: column?.id ?? null,
    builtBy: card?.builtBy ?? null,
    ...beside(view, number),
  };
}

// What the builder did on it so far, and the question it waits on.
function beside(view: FactoryView | null | undefined, number: number) {
  return {
    trace: view?.builder.trace[number] ?? [],
    waiting: view?.waiting.find((one) => one.number === number) ?? null,
  };
}

// The board less the cards just deleted.
function without(view: FactoryView, gone: number[]): FactoryView {
  if (gone.length === 0) return view;
  return {
    ...view,
    columns: view.columns.map((column) => ({
      ...column,
      cards: column.cards.filter((card) => !gone.includes(card.number)),
    })),
  };
}

// The factory's hold for the new Kobble, what waits for the owner
// (questions, keys to set up, stuck cards), then the columns.
function Board({
  view,
  products,
}: Readonly<{ view: FactoryView; products: FactoryState["products"] }>) {
  const t = useTranslation().t;
  // Connected, but not read yet (just started): no empty columns meanwhile.
  if (view.connected && view.read === null)
    return (
      <p className="flex items-center gap-2 text-[13px] text-muted-foreground">
        <LoaderCircle aria-hidden className="size-4 animate-spin" />
        {t("factory.reading")}
      </p>
    );
  return (
    <>
      <HoldLine hold={view.hold} />
      {view.connected && <WaitingCards waiting={view.waiting} />}
      <SetupList products={products} />
      {view.connected && <StuckList stuck={view.stuck} />}
      <Columns view={view} />
    </>
  );
}

// The board's columns, side by side and the same height (the window's,
// less the page's head); each scrolls on its own. Done shows its latest
// cards, the rest under Show all.
function Columns({ view }: Readonly<{ view: FactoryView }>) {
  if (!view.connected) return <NotConnected />;
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:h-[calc(100dvh-150px)] xl:min-h-[360px] xl:grid-cols-4">
      {view.columns.map((column) => (
        <Column key={column.id} column={column} now={view.builder.now} />
      ))}
    </div>
  );
}

// The builder's quiet line and switch, Read it again, and the board where
// it lives, when that is elsewhere.
function Builder({
  view,
  press,
  away,
}: Readonly<{
  view: FactoryView;
  press: (path: string, body?: object) => void;
  away: { href: string; site: string } | null;
}>) {
  const t = useTranslation().t;
  const [reading, setReading] = useState(false);
  return (
    <>
      <label className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
        <Switch
          checked={view.builder.on}
          onCheckedChange={(on) => {
            press("/api/builder", { on });
          }}
        />
        {view.builder.working && (
          <LoaderCircle
            aria-hidden
            className="size-3.5 flex-none animate-spin text-blue"
          />
        )}
        {builderWords(view.builder, t)}
      </label>
      <Button
        variant="ring"
        size="pill"
        onClick={() => {
          setReading(true);
          setTimeout(() => {
            setReading(false);
          }, 900);
          press("/api/work/refresh");
        }}
      >
        <RefreshCw
          aria-hidden
          strokeWidth={2}
          className={cn("size-[15px]", reading && "animate-spin")}
        />
        {t("factory.readAgain")}
      </Button>
      {away && (
        <Button asChild variant="ring" size="pill">
          <a href={away.href} target="_blank" rel="noreferrer">
            {t("factory.openOn", { site: away.site })}{" "}
            <ArrowUpRight aria-hidden className="size-4" />
          </a>
        </Button>
      )}
    </>
  );
}

function builderWords(builder: FactoryView["builder"], m: TFunction): string {
  // Only how many cards are at work; which one and what it does is on the
  // cards and in their panels.
  if (builder.working)
    return m("factory.builder.building", {
      count: Math.max(builder.cards.length, 1),
    });
  return builder.on ? m("factory.builder.on") : m("factory.builder.off");
}

function NotConnected() {
  const t = useTranslation().t;
  return (
    <div className={`${CARD} grid justify-items-start gap-3 px-6 py-6`}>
      <p className="text-[15px] font-semibold">
        {t("factory.notConnected.title")}
      </p>
      <p className="max-w-prose text-[13px] text-muted-foreground">
        {t("factory.notConnected.text")}
      </p>
      <Button asChild size="pill" className="mt-1">
        <Link to="/connect">
          <Plug aria-hidden />
          {t("factory.notConnected.connect")}
        </Link>
      </Button>
    </div>
  );
}

// The board as the page shows it, read again each time the factory read
// its board on GitHub (the state's stream says when), not only when
// Kobble's files change.
function useFactoryView(state: FactoryState): Read<FactoryView> {
  const read = state.work?.read ?? "";
  return useRead(`/api/kobble/factory?read=${read}`, factoryViewSchema);
}
