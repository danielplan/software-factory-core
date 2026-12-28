// The card every thing on the board sits in, all alike: white, the same edge
// (green on the prototype agreed to build), corner, shadow and margin; on top,
// its kind's tag, to drag it by, and what can be done with it (a prototype's
// Build this); under it its title, and all on one left edge. A ring
// while the kobold points at it or a person attached it. Drawn invisibly
// until the board has laid it out.

import { Handle, Position } from "@xyflow/react";
import { X } from "lucide-react";
import { type ReactNode, use } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { cn } from "@/lib/utils";

import { KoboldHead } from "@/components/kobold-face";

import { AskExpertButton, askExpert } from "../expert/ask-expert";
import { EXPERT } from "../expert/expert-face";
import { KINDS } from "../kinds";
import { BoardProblem } from "./board-problem";
import { BoardClosed } from "./closed.ts";
import { ExpertLabel } from "./expert-label";
import { droppedCard, type ThingData } from "./nodes";
import { type Waiting, waitingWords } from "./question";

// What a person does on the board; why it did not work is said.
export function useBoardDo(exploration: string) {
  const say = use(BoardProblem);
  const closed = use(BoardClosed);
  return (path: string, body: Record<string, unknown>) => {
    // Read only: a tap on a finished board changes nothing.
    if (closed) return Promise.resolve();
    say(null);
    return post(`/api/kobble/explorations/${path}`, {
      id: exploration,
      ...body,
    }).catch((error: unknown) => {
      say(messageOf(error));
    });
  };
}

// The person's own pictures and files can be taken off.
function RemoveButton({ data }: Readonly<{ data: ThingData }>) {
  const t = useTranslation().t;
  const { thing, page } = data;
  const act = useBoardDo(page.exploration.id);
  const closed = use(BoardClosed);
  if (closed || thing.by !== "person" || !droppedCard(thing)) return null;
  return (
    <button
      type="button"
      aria-label={t("explore.board.remove")}
      className="nodrag grid size-5 place-items-center rounded-full text-faint hover:text-foreground"
      onClick={() => {
        void act("board", { do: { act: "remove", id: thing.id } });
      }}
    >
      <X aria-hidden className="size-3.5" />
    </button>
  );
}

export function Frame({
  data,
  title,
  tag,
  glow = false,
  action,
  width,
  kindAs,
  badge,
  waiting,
  children,
}: Readonly<{
  data: ThingData;
  // Its own width, for a card that sizes itself to what it shows (a
  // diagram, a sketch); others take their kind's width (nodes.ts).
  width?: number;
  title?: string;
  // After the kind, in its badge: the prototype's letter.
  tag?: string;
  // Glows while the kobold works on it (a prototype being made).
  glow?: boolean;
  // On its bar, on the right: what can be done with it.
  action?: ReactNode;
  // Its kind in other words (a table is a comparison).
  kindAs?: string;
  // Whose tag and colour it wears, when not its own (a card that runs the
  // app reads as a prototype).
  badge?: ThingData["thing"]["kind"];
  // It shows a question: waiting for the team, or answered.
  waiting?: Waiting;
  children: ReactNode;
}>) {
  const t = useTranslation().t;
  const { thing, pointed, attached, placed } = data;
  const kindName = kindAs ?? t(`explore.kinds.${badge ?? thing.kind}`);
  const looked = data.page.expert.looking?.thing === thing.id;
  return (
    <article
      aria-label={title ? `${kindName}: ${title}` : kindName}
      style={width === undefined ? undefined : { width }}
      className={cn(
        "group/thing relative grid gap-2 rounded-[14px] border bg-card p-3 text-left text-[13px] shadow-[0_1px_2px_rgb(20_24_36/0.04)] transition-[opacity,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-14px_rgb(20_24_36/0.35)]",
        thing.kind === "prototype" && thing.agreed
          ? "border-[#12a594]"
          : "border-line-soft",
        marksOf({ pointed, attached, placed, glow, looked }),
        waiting === "waiting" && "border-blue/50 ring-4 ring-blue/15",
      )}
    >
      {looked && <ExpertReading />}
      <Handle type="target" position={Position.Left} className="opacity-0" />
      <FrameBar
        data={data}
        tag={tag}
        kindAs={kindAs}
        badge={badge}
        action={action}
        waiting={waiting}
        title={title}
      />
      {title && (
        <div className="text-[13.5px] font-semibold leading-snug">{title}</div>
      )}
      <ExpertLabel data={data} />
      {children}
      <Handle type="source" position={Position.Right} className="opacity-0" />
    </article>
  );
}

// What is going on with a card, on its outline: the kobold pointing at it,
// a person attaching it, not laid out yet, being made, the Expert looking.
function marksOf(on: {
  pointed: boolean;
  attached: boolean;
  placed: boolean;
  glow: boolean;
  looked: boolean;
}): string {
  return cn(
    on.pointed && "ring-4 ring-blue/40",
    on.attached && "ring-2 ring-blue ring-offset-2",
    !on.placed && "opacity-0",
    on.glow && "border-blue/50 motion-safe:animate-making-glow",
    on.looked && "border-[#6d4ad8]/50 motion-safe:animate-expert-glow",
  );
}

// The Expert looking at the card: a soft light reads down it, and a tag
// with its face says so.
function ExpertReading() {
  const t = useTranslation().t;
  return (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[14px]"
      >
        <span className="absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-transparent via-[#6d4ad8]/10 to-transparent motion-safe:animate-expert-read" />
      </span>
      <span className="pointer-events-none absolute -top-3 right-3 z-10 inline-flex items-center gap-1 rounded-full border border-[#6d4ad8]/30 bg-[#f1ecfd] py-0.5 pr-2 pl-0.5 text-[11px] font-semibold text-[#6d4ad8] shadow-[0_2px_8px_-2px_rgb(109_74_216/0.35)]">
        <KoboldHead
          size={16}
          hat={EXPERT.hat}
          color={EXPERT.color}
          className="motion-safe:animate-bob"
        />
        {t("expert.lookingCard")}
      </span>
    </>
  );
}

// The bar on top of a card, to drag it by: its kind's tag and its buttons.
function FrameBar({
  data,
  tag,
  kindAs,
  badge,
  action,
  waiting,
  title,
}: Readonly<{
  data: ThingData;
  title?: string;
  tag?: string;
  kindAs?: string;
  badge?: ThingData["thing"]["kind"];
  action?: ReactNode;
  waiting?: Waiting;
}>) {
  const t = useTranslation().t;
  const { thing } = data;
  return (
    <header className="thing-handle flex min-h-7 min-w-0 cursor-grab items-center gap-1.5 text-[12px] text-muted-foreground active:cursor-grabbing">
      <KindBadge kind={badge ?? thing.kind} tag={tag} name={kindAs} />
      <span className="ml-auto flex items-center gap-1">
        {waiting && (
          <b
            className={cn(
              "text-[11.5px] font-semibold",
              waiting === "waiting" ? "text-blue" : "text-[#0b7a6d]",
            )}
          >
            {t(waitingWords[waiting])}
          </b>
        )}
        {action}
        <AskOnCard data={data} name={title || kindAs} />
        <RemoveButton data={data} />
      </span>
    </header>
  );
}

// The Expert's face on every card, with its other quiet buttons: always on
// the newest drawing, on the others when the mouse is over them.
function AskOnCard({
  data,
  name,
}: Readonly<{ data: ThingData; name?: string }>) {
  const t = useTranslation().t;
  const { thing, page } = data;
  const closed = use(BoardClosed);
  const say = use(BoardProblem);
  if (closed || page.exploration.status !== "exploring") return null;
  const newest = page.board.things.findLast((one) => one.kind === "drawing");
  const title = name || t(`explore.kinds.${thing.kind}`);
  return (
    <AskExpertButton
      calm={newest?.id !== thing.id}
      onClick={() => {
        say(null);
        askExpert(page.exploration.id, {
          words: t("expert.askAbout", { title }),
          thing: thing.id,
          title,
        }).catch((error: unknown) => {
          say(messageOf(error));
        });
      }}
    />
  );
}

function KindBadge({
  kind,
  tag,
  name: named,
}: Readonly<{
  kind: ThingData["thing"]["kind"];
  tag?: string;
  name?: string;
}>) {
  const t = useTranslation().t;
  const { Icon, tint } = KINDS[kind];
  const name = named ?? t(`explore.kinds.${kind}`);
  return (
    <span
      className={cn(
        "inline-flex h-5 flex-none items-center gap-1 rounded-full px-1.5 text-[11px] font-medium",
        tint,
      )}
    >
      <Icon aria-hidden className="size-3" />
      {tag ? `${name} ${tag}` : name}
    </span>
  );
}
