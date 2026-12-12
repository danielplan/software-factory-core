// The Expert in the exploration's chat, as a member: its face on the left,
// its name above, one card under it. A point comes in folded, as a raised
// hand: "Has a thought about the prototype", with Look. Pressing it shows the
// thing on the board (rung, as when Doodle points) and opens the same card:
// the problem in one line; "I'd …", what it would change, in one sentence,
// with a preview when that is visual; the principle as one folded line; and
// the answers, Do it, Leave it (with an optional reason, which may become a
// house rule) and Why?. Once Do it is pressed its steps tick off in the same
// card; when it is done the chat gets one quiet line, "Expert changed 2
// things on the board · Show". Its answer when asked (@Expert) or to Why? is
// a short message quoting what it answers.

import { Check, ChevronDown, Hand, Loader, Undo2 } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { Markdown } from "@/components/markdown";
import { Message } from "@/components/ui/message";
import { cn } from "@/lib/utils";

import { MemberAvatar } from "../member-avatar";
import { prototypeThing, useShowOnBoard } from "../show-on-board";
import { QuietLine } from "../quiet-line";
import { holeOf } from "./hole";
import { Acts } from "./point-acts";
import { AskedLine, Change, Suggestion } from "./point-notes";
import { BasedOn, Part } from "./point-parts";
import { Preview } from "./point-preview";
import { Work } from "./point-work";
import { EXPERT, type Point } from "./expert-face";
import { pointAnchor } from "./points";

type Said = ExplorationPage["talk"]["messages"][number];

export function ExpertSaid({
  page,
  said,
}: Readonly<{ page: ExplorationPage; said: Said }>) {
  if (said.point)
    return <RaisedHand page={page} said={said} point={said.point} />;
  if (said.changed) return <ChangedLine changed={said.changed} />;
  return <Answer said={said} />;
}

// The Expert's face and name, with what it says under the name.
function Member({
  anchor,
  children,
}: Readonly<{ anchor?: string; children: ReactNode }>) {
  const t = useTranslation().t;
  return (
    <Message id={anchor} className="w-full max-w-[94%] text-[13px]">
      <MemberAvatar>
        <KoboldHead size={26} hat={EXPERT.hat} color={EXPERT.color} />
      </MemberAvatar>
      <div className="grid min-w-0 flex-1 gap-1">
        <span
          className="text-[11px] font-semibold"
          style={{ color: EXPERT.color }}
        >
          {t("expert.name")}
        </span>
        {children}
      </div>
    </Message>
  );
}

// The point: a raised hand, opened on a press.
function RaisedHand({
  page,
  said,
  point,
}: Readonly<{ page: ExplorationPage; said: Said; point: Point }>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  const show = useShowOnBoard();
  const thing =
    point.on ??
    (point.prototype ? prototypeThing(page, point.prototype) : null);
  const raised = point.state === "open";
  const working = point.state === "doing";
  const title = useTitle(page, point);
  return (
    <Member anchor={pointAnchor(point.id)}>
      <div
        className={cn(
          "overflow-hidden rounded-xl rounded-tl-md border",
          raised
            ? "border-[#6d4ad8]/30 bg-[#f7f4fe]"
            : "border-border bg-card text-muted-foreground",
        )}
      >
        <button
          type="button"
          aria-expanded={open || working}
          onClick={() => {
            if (!open && thing) show(thing);
            setOpen((now) => !now);
          }}
          className={cn(
            "flex w-full items-center gap-2 px-3 py-2 text-left",
            raised ? "hover:bg-[#efe9fd]" : "hover:bg-wash",
          )}
        >
          <HandOrDone raised={raised} working={working} />
          <span
            className={cn(
              "min-w-0 flex-1",
              raised && "font-medium text-foreground",
            )}
          >
            {title}
          </span>
          {raised && !open && (
            <span
              className="flex-none text-[12px] font-semibold"
              style={{ color: EXPERT.color }}
            >
              {t("expert.look")}
            </span>
          )}
          <ChevronDown
            aria-hidden
            className={cn(
              "size-3.5 flex-none text-muted-foreground transition-transform",
              open && "rotate-180",
            )}
          />
        </button>
        {(open || working) && (
          <PointBody id={page.exploration.id} text={said.text} point={point} />
        )}
      </div>
    </Member>
  );
}

// A raised hand, waving as it comes in; while it works, a spinner; once
// decided, a check.
function HandOrDone({
  raised,
  working,
}: Readonly<{ raised: boolean; working: boolean }>) {
  if (working)
    return (
      <Loader
        aria-hidden
        className="size-3.5 flex-none text-muted-foreground motion-safe:animate-spin"
      />
    );
  if (!raised) return <Check aria-hidden className="size-3.5 flex-none" />;
  return (
    <Hand
      aria-hidden
      className="size-4 flex-none origin-bottom motion-safe:animate-wave"
      style={{ color: EXPERT.color }}
    />
  );
}

// The folded card's words: the raised hand (about the prototype, or the
// choice it sits on), or what happened with it. Points before Do it said
// "fix": they read as done.
function useTitle(page: ExplorationPage, point: Point): string {
  const t = useTranslation().t;
  if (point.state !== "open") return t(`expert.state.${point.state}`);
  if (point.asked) return t("expert.handAsked");
  if (point.prototype) return t("expert.hand");
  const on = page.board.things.find((one) => one.id === point.on);
  return on?.kind === "choice" ? t("expert.handChoice") : t("expert.handPlain");
}

// The point, opened: the problem in one line, what the Expert would change
// (with a preview), what it is based on, the answers; once it is being done,
// its steps; undone, how it stands.
function PointBody({
  id,
  text,
  point,
}: Readonly<{ id: string; text: string; point: Point }>) {
  const t = useTranslation().t;
  const { hole, more } = holeOf(text);
  const why = [more, point.why].filter(Boolean).join(" ");
  return (
    <div className="grid gap-3 border-t border-[#6d4ad8]/15 px-3 pt-2.5 pb-3">
      <AskedLine asked={point.asked} />
      <p className="text-[13px] leading-snug font-medium text-foreground">
        {hole}
      </p>
      {point.change ? (
        <Change change={point.change} />
      ) : (
        <Suggestion todo={point.todo} />
      )}
      {point.preview && <Preview preview={point.preview} />}
      <Work point={point} />
      <BasedOn rule={point.rule} why={why} point={point} />
      {point.state === "open" && <Acts id={id} point={point} />}
      {point.state === "undone" && (
        <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          <Undo2 aria-hidden className="size-3.5" />
          {t("expert.undoneLine")}
        </p>
      )}
      {point.state === "kept" && point.reason && (
        <Part label={t("expert.reasonLabel")}>{point.reason}</Part>
      )}
    </div>
  );
}

// The quiet line once the Expert has done a point: what it changed, and
// Show, which moves the board to the first thing it touched.
function ChangedLine({
  changed,
}: Readonly<{ changed: NonNullable<Said["changed"]> }>) {
  const t = useTranslation().t;
  const show = useShowOnBoard();
  const [first] = changed.things;
  return (
    <QuietLine
      face={<KoboldHead size={18} hat={EXPERT.hat} color={EXPERT.color} />}
      name={t("expert.name")}
      color={EXPERT.color}
      onPress={
        first
          ? () => {
              show(first);
            }
          : undefined
      }
    >
      {t("expert.changedLine", { count: changed.things.length })}
      {first && (
        <span className="font-semibold">
          {" · "}
          {t("expert.show")}
        </span>
      )}
    </QuietLine>
  );
}

// Its answer when asked: a short message quoting what it answers.
function Answer({ said }: Readonly<{ said: Said }>) {
  const { reply } = said;
  return (
    <Member>
      <div className="grid gap-1 rounded-xl rounded-tl-md bg-[#f7f4fe] px-3 py-2">
        {reply && (
          <p className="border-l-2 border-border pl-2 text-[12px] text-muted-foreground">
            {reply.quote}
          </p>
        )}
        <div className="text-foreground">
          <Markdown text={said.text} />
        </div>
      </div>
    </Member>
  );
}
