// A card with no type: its title, what is written on it, Bigger, the version
// before when there is one, and, under the card taken, the ones put away. One
// that runs the app shows it above what is written (card-app.tsx), with Full
// screen in place of Bigger while it runs.

import type { NodeProps } from "@xyflow/react";
import { ChevronLeft, ChevronRight, Maximize } from "lucide-react";
import { use, useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { awayUnder } from "./away";
import { CardBigger } from "./card-bigger";
import { BoardClosed } from "./closed.ts";
import { CardContent } from "./card-content";
import { AppVersionBefore, CardApp } from "./card-app";
import { UnfoldedContext } from "./card-unfolded";
import { isAppCard } from "../running.ts";
import { FRAMES } from "./screen-kind";
import { Frame, useBoardDo } from "./frame";
import { useFullScreen } from "./full-screen-state";
import type { ThingNode } from "./nodes";
import type { Thing } from "@software-factory/core";
import { SketchWidthsContext } from "./sketch-widths";

type Card = Extract<Thing, { kind: "card" }>;

export function CardNode({ data }: NodeProps<ThingNode>) {
  const { thing, page } = data;
  const act = useBoardDo(page.exploration.id);
  const { widthOf, say } = use(SketchWidthsContext);
  const onNeed = useCallback(
    (need: number) => {
      say(thing.id, { need, way: false });
    },
    [say, thing.id],
  );
  useEffect(
    () => () => {
      say(thing.id, null);
    },
    [say, thing.id],
  );
  const closed = use(BoardClosed);
  if (thing.kind !== "card") return null;
  const others = awayUnder(page.board.things).get(thing.id) ?? [];
  const content = (
    <CardContent
      card={thing}
      exploration={page.exploration.id}
      tokens={page.look}
      onNeed={onNeed}
    />
  );
  const app = isAppCard(thing) ? thing : null;
  return (
    <Frame
      data={data}
      width={
        app
          ? FRAMES[app.screen ?? "desktop"].shown.width + 30
          : widthOf(thing.id)
      }
      bar={<Bar card={thing} page={page} closed={closed} content={content} />}
    >
      <div className={cn(thing.away && "opacity-60")}>
        {app && !thing.away && <CardApp card={app} page={page} />}
        {content}
      </div>
      {thing.away && !closed && <BringBack act={act} id={thing.id} />}
      {others.length > 0 && <Others card={thing.id} count={others.length} />}
    </Frame>
  );
}

// Its title, Bigger and the version before.
function Bar({
  card,
  page,
  closed,
  content,
}: Readonly<{
  card: Card;
  page: ThingNode["data"]["page"];
  closed: boolean;
  content: React.ReactNode;
}>) {
  const act = useBoardDo(page.exploration.id);
  const app = isAppCard(card) ? card : null;
  return (
    <Head
      title={card.title}
      shown={card.shown}
      // A finished board steps through no versions: that is a change too.
      versions={closed ? 0 : card.versions.length}
      show={(shown) => {
        void act("board", { do: { act: "version", id: card.id, shown } });
      }}
    >
      {!app && <CardBigger title={card.title}>{content}</CardBigger>}
      {app && !closed && <OpenFullScreen app={app} page={page} />}
      {app && !closed && <AppVersionBefore card={app} page={page} />}
    </Head>
  );
}

// Full screen, with words, while the app runs.
function OpenFullScreen({
  app,
  page,
}: Readonly<{
  app: Parameters<typeof AppVersionBefore>[0]["card"];
  page: ThingNode["data"]["page"];
}>) {
  const t = useTranslation().t;
  const full = useFullScreen();
  const run = page.runs.find((one) => one.version === app.key);
  if (run?.state !== "running") return null;
  return (
    <Button
      variant="ring"
      size="pill-sm"
      className="nodrag"
      onClick={() => {
        full.open(app.key);
      }}
    >
      <Maximize aria-hidden />
      {t("explore.full.open")}
    </Button>
  );
}

function Head({
  title,
  shown,
  versions,
  show,
  children,
}: Readonly<{
  title: string;
  shown: number;
  versions: number;
  show: (shown: number) => void;
  children: React.ReactNode;
}>) {
  const t = useTranslation().t;
  return (
    <header className="thing-handle flex min-w-0 cursor-grab items-start gap-1 active:cursor-grabbing">
      <h3 className="m-0 min-w-0 flex-1 pt-1 text-[14px] leading-snug font-semibold break-words">
        {title}
      </h3>
      {shown > 0 && versions > 0 && (
        <Step
          label={t("explore.card.versionBefore")}
          onClick={() => {
            show(shown - 1);
          }}
        >
          <ChevronLeft aria-hidden className="size-3.5" />
        </Step>
      )}
      {shown < versions - 1 && (
        <Step
          label={t("explore.card.versionAfter")}
          onClick={() => {
            show(shown + 1);
          }}
        >
          <ChevronRight aria-hidden className="size-3.5" />
        </Step>
      )}
      {versions > 1 && (
        <span className="pt-1.5 text-[11.5px] whitespace-nowrap text-muted-foreground">
          {t("explore.card.version", { at: shown + 1, of: versions })}
        </span>
      )}
      {children}
    </header>
  );
}

function Step({
  label,
  onClick,
  children,
}: Readonly<{
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}>) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="nodrag grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-hover hover:text-foreground"
      onClick={onClick}
    >
      {children}
    </button>
  );
}

const LINK =
  "nodrag justify-self-start text-[12px] font-medium text-primary underline underline-offset-2";

function BringBack({
  act,
  id,
}: Readonly<{ act: ReturnType<typeof useBoardDo>; id: string }>) {
  const t = useTranslation().t;
  return (
    <button
      type="button"
      className={LINK}
      onClick={() => {
        void act("board", { do: { act: "back", ids: [id] } });
      }}
    >
      {t("explore.card.bringBack")}
    </button>
  );
}

function Others({ card, count }: Readonly<{ card: string; count: number }>) {
  const t = useTranslation().t;
  const { unfolded, toggle } = use(UnfoldedContext);
  const open = unfolded.includes(card);
  return (
    <button
      type="button"
      aria-expanded={open}
      className={LINK}
      onClick={() => {
        toggle(card);
      }}
    >
      {open
        ? t("explore.card.hideOthers")
        : t("explore.card.others", { count })}
    </button>
  );
}
