// Factory: the connected board, in four columns (To do, Building,
// Review, Done). Each card has its number, type and title, and a small chip
// only in a special case (board-card.tsx). The builder, which builds the
// cards in To do, is one pill with its switch in the header
// (builder-pill.tsx), with "Read it again" as an icon beside it. Above
// the columns, what waits for the owner: the builder's questions, the keys
// the products need from the owner (Needs setup) and the cards it got stuck
// on (Stuck). Without a board, the page says so and
// leads to connecting one. "How it builds", at the head of Building, opens
// the build line the builder follows (/build/flow, flow-dialog.tsx).

import { Link } from "react-router";
import { LoaderCircle, Plug } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { type FactoryState, messageOf, post } from "@/api/client";
import { elsewhereOf } from "@/lib/board-place";
import { PageHead } from "@/components/layout/page-head";
import { ProblemBox } from "@/components/layout/problem-box";
import { Button } from "@/components/ui/button";
import { type Read, useRead } from "@/api/query";
import { type FactoryView, factoryViewSchema } from "@/api/schemas/factory";
import { CARD } from "@/components/page-bits";

import { OpenCard } from "./board-card";
import type { BuildNext } from "./card-menu";
import { Builder } from "./builder-pill";
import { Column } from "./board-column";
import { CardPanel, type Known } from "./card-panel";
import { MergesHere } from "./card-review";
import { HowItBuilds } from "./flow-dialog";
import { HoldLine } from "./hold-line";
import { useOpenCard } from "./linked-card";
import type { MoveCard } from "./card-order";
import { boardAddress } from "./board-address";
import { useTodoOrder } from "./todo-order";
import { SetupList } from "./setup-keys";
import { StuckBar } from "./stuck-bar";
import { WaitingCards } from "./waiting-card";

export function FactoryPage({
  state,
  open: tab,
}: Readonly<{ state: FactoryState; open: string | null }>) {
  const t = useTranslation().t;
  const { data, problem, stale } = useFactoryView(state);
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
  const order = useTodoOrder(data);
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
          data?.connected && <Builder view={data} press={press} away={away} />
        }
      />
      <HowItBuilds state={state} open={tab === "flow"} />
      <Problem text={shown} />
      <RefreshNote failed={stale === true} />
      <OpenCard value={setOpen}>
        <MergesHere value={order.view?.merges === true}>
          {order.view && (
            <Board
              view={without(order.view, gone)}
              products={state.products}
              move={order.move}
              problem={order.problem}
            />
          )}
        </MergesHere>
      </OpenCard>
      {open !== null && (
        <CardPanel
          number={open}
          site={away?.site ?? null}
          known={knownOf(order.view, open)}
          buildNext={buildNextOf(order.view, open, order.move)}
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

function Problem({ text }: Readonly<{ text: string | null }>) {
  const t = useTranslation().t;
  return text ? (
    <ProblemBox title={t("factory.didNotWork")} text={text} />
  ) : null;
}

// When the newest read of the board failed and the last one stays: a small
// quiet note, gone with the next good read.
function RefreshNote({ failed }: Readonly<{ failed: boolean }>) {
  const t = useTranslation().t;
  if (!failed) return null;
  return (
    <p role="status" className="text-xs text-faint">
      {t("factory.refreshFailed")}
    </p>
  );
}

// What the board knows of a card already: the card, its column, what the
// builder did on it so far, the question it waits on, and whether an agent
// works on it now.
function knownOf(view: FactoryView | null | undefined, number: number): Known {
  const column = view?.columns.find((one) =>
    one.cards.some((card) => card.number === number),
  );
  return {
    card: column?.cards.find((one) => one.number === number) ?? null,
    place: column?.id ?? null,
    trace: view?.builder.trace[number] ?? [],
    waiting: view?.waiting.find((one) => one.number === number) ?? null,
    working: view ? number in view.builder.now : false,
  };
}

// Build next, for a card waiting its turn in To do on a board that keeps an
// order.
function buildNextOf(
  view: FactoryView | null,
  number: number,
  move: MoveCard,
): BuildNext | null {
  const todo = view?.columns.find((one) => one.id === "todo");
  const own = todo?.cards.filter((card) => !card.planned) ?? [];
  const card = own.find((one) => one.number === number);
  if (!view?.orders || !card) return null;
  return {
    first: own[0] === card,
    waitsFor: card.waitsFor,
    run: () => {
      move(number, null);
    },
  };
}

// The board less the cards just deleted (a column that lost none stays the
// same object, so it does not draw again).
function without(view: FactoryView, gone: number[]): FactoryView {
  if (gone.length === 0) return view;
  return {
    ...view,
    columns: view.columns.map((column) =>
      column.cards.some((card) => gone.includes(card.number))
        ? {
            ...column,
            cards: column.cards.filter((card) => !gone.includes(card.number)),
          }
        : column,
    ),
  };
}

// How To do's order is changed, and why it was not.
type TodoOrder = {
  move: MoveCard;
  problem: string | null;
};

// The factory's hold for the new Kobble, what waits for the owner
// (questions, keys to set up, stuck cards), then the columns.
function Board({
  view,
  products,
  ...order
}: Readonly<
  { view: FactoryView; products: FactoryState["products"] } & TodoOrder
>) {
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
      {view.connected && <StuckBar stuck={view.stuck} />}
      <Columns view={view} {...order} />
    </>
  );
}

// The board's columns, side by side and the same height (the window's,
// less the page's head); each scrolls on its own. Done shows its latest
// cards, the rest under Show all.
function Columns({
  view,
  move,
  problem,
}: Readonly<{ view: FactoryView } & TodoOrder>) {
  if (!view.connected) return <NotConnected />;
  return (
    <div className="grid gap-3 md:grid-cols-2 xl:h-[calc(100dvh-150px)] xl:min-h-[360px] xl:grid-cols-4">
      {view.columns.map((column) => (
        <Column
          key={column.id}
          column={column}
          now={view.builder.now}
          {...(column.id === "todo" && {
            move: view.orders ? move : undefined,
            problem,
          })}
        />
      ))}
    </div>
  );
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
// its board on GitHub (the state's stream says when) and at each step of a
// merge, not only when Kobble's files change. The address changes with each read, so the last
// board stays while the next comes in, and when a read fails.
function useFactoryView(state: FactoryState): Read<FactoryView> {
  return useRead(boardAddress(state.work), factoryViewSchema, {
    keep: true,
  });
}
