// The Expert in the exploration's chat, as a member: its face on the left,
// its name above, one card under it. A point comes in folded, as a raised
// hand: "Has a thought about the prototype", with Look. Pressing it shows the
// thing on the board (rung, as when Doodle points) and opens the same card
// in sections: the problem in plain sentences; where it was seen; what it
// is based on (a rule from the Expert's rulebooks, with its source); the
// suggested fix; the two answers, Change it (Tinker takes it as a change) and
// Leave it (with an optional reason, which may become a house rule), with
// Why at the end of the row, opening as its own section. Once decided, the
// folded card says what was done. Its answer when asked (@Expert) is a short
// message quoting what it answers.

import { Check, ChevronDown, ExternalLink, Hand } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, messageOf, post } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { cn } from "@/lib/utils";

import { MemberAvatar } from "../member-avatar";
import { prototypeThing, useShowOnBoard } from "../show-on-board";
import { holeOf } from "./hole";
import { EXPERT, type Point } from "./expert-face";

type Said = ExplorationPage["talk"]["messages"][number];

export function ExpertSaid({
  page,
  said,
}: Readonly<{ page: ExplorationPage; said: Said }>) {
  if (said.point)
    return <RaisedHand page={page} said={said} point={said.point} />;
  return <Answer said={said} />;
}

// The Expert's face and name, with what it says under the name.
function Member({ children }: Readonly<{ children: ReactNode }>) {
  const t = useTranslation().t;
  return (
    <Message className="w-full max-w-[94%] text-[12.5px]">
      <MemberAvatar>
        <KoboldHead size={26} hat={EXPERT.hat} color={EXPERT.color} />
      </MemberAvatar>
      <div className="grid min-w-0 flex-1 gap-1">
        <span
          className="text-[11px] font-semibold"
          style={{ color: EXPERT.color }}
        >
          {t("explore.expert.name")}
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
  const title = useTitle(point);
  return (
    <Member>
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
          aria-expanded={open}
          onClick={() => {
            if (!open && thing) show(thing);
            setOpen((now) => !now);
          }}
          className={cn(
            "flex w-full items-center gap-2 px-3 py-2 text-left",
            raised ? "hover:bg-[#efe9fd]" : "hover:bg-wash",
          )}
        >
          <HandOrDone raised={raised} />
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
              {t("explore.expert.look")}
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
        {open && (
          <PointBody id={page.exploration.id} text={said.text} point={point} />
        )}
      </div>
    </Member>
  );
}

// A raised hand, waving as it comes in; once decided, a check.
function HandOrDone({ raised }: Readonly<{ raised: boolean }>) {
  if (!raised) return <Check aria-hidden className="size-3.5 flex-none" />;
  return (
    <Hand
      aria-hidden
      className="size-4 flex-none origin-bottom motion-safe:animate-wave"
      style={{ color: EXPERT.color }}
    />
  );
}

// The folded card's words: the raised hand, or what was done.
function useTitle(point: Point): string {
  const t = useTranslation().t;
  if (point.state !== "open") return t(`explore.expert.state.${point.state}`);
  return point.prototype
    ? t("explore.expert.hand")
    : t("explore.expert.handPlain");
}

// A labelled part of the opened point: "Suggested fix", "Why".
function Part({
  label,
  children,
}: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <div className="grid gap-0.5">
      <span className="text-[10.5px] font-semibold tracking-wide text-muted-foreground uppercase">
        {label}
      </span>
      <p className="text-[12.5px] text-foreground-2">{children}</p>
    </div>
  );
}

// What the point is based on: the rule's name, its words, its source.
function Rule({ rule }: Readonly<{ rule: NonNullable<Point["rule"]> }>) {
  const t = useTranslation().t;
  return (
    <div className="grid gap-0.5">
      <span className="text-[10.5px] font-semibold tracking-wide text-muted-foreground uppercase">
        {t("explore.expert.ruleLabel")}
      </span>
      <p className="text-[12.5px] font-medium text-foreground">{rule.name}</p>
      <p className="text-[12px] text-muted-foreground">
        {rule.says}{" "}
        {rule.link && (
          <a
            href={rule.link}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-0.5 whitespace-nowrap underline-offset-2 hover:text-foreground hover:underline"
          >
            {t("explore.expert.source")}
            <ExternalLink aria-hidden className="size-3" />
          </a>
        )}
      </p>
    </div>
  );
}

// The point, opened: the problem, the suggested fix, why, the answers.
function PointBody({
  id,
  text,
  point,
}: Readonly<{ id: string; text: string; point: Point }>) {
  const t = useTranslation().t;
  const { hole, more } = holeOf(text);
  const why = [more, point.why].filter(Boolean).join(" ");
  const [whyOpen, setWhyOpen] = useState(false);
  return (
    <div className="grid gap-3 border-t border-[#6d4ad8]/15 px-3 pt-2.5 pb-3">
      <p className="text-[13px] leading-snug text-foreground">{hole}</p>
      {point.seen && (
        <Part label={t("explore.expert.seenLabel")}>{point.seen}</Part>
      )}
      {point.rule && <Rule rule={point.rule} />}
      <Part label={t("explore.expert.fixLabel")}>{point.todo}</Part>
      {whyOpen && why && <Part label={t("explore.expert.whyLine")}>{why}</Part>}
      {point.state === "open" && (
        <Acts
          id={id}
          point={point}
          onWhy={
            why && !whyOpen
              ? () => {
                  setWhyOpen(true);
                }
              : null
          }
        />
      )}
      {point.state !== "open" && point.reason && (
        <Part label={t("explore.expert.reasonLabel")}>{point.reason}</Part>
      )}
    </div>
  );
}

// Change it, Leave it (with why, optional), and Why as a link.
function Acts({
  id,
  point,
  onWhy,
}: Readonly<{ id: string; point: Point; onWhy: (() => void) | null }>) {
  const t = useTranslation().t;
  const [keeping, setKeeping] = useState(false);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const act = (what: "fix" | "keep", more: object = {}) =>
    post(`/api/kobble/explorations/expert/${what}`, {
      id,
      point: point.id,
      ...more,
    }).then(
      () => {
        setProblem(null);
      },
      (error: unknown) => {
        setProblem(messageOf(error));
      },
    );
  return (
    <div className="grid gap-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <Button size="xs" onClick={() => act("fix")}>
          {t("explore.expert.change")}
        </Button>
        <Button
          size="xs"
          variant="outline"
          onClick={() => {
            setKeeping((now) => !now);
          }}
        >
          {t("explore.expert.leave")}
        </Button>
        {onWhy && (
          <button
            type="button"
            className="ml-auto text-[12px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
            onClick={onWhy}
          >
            {t("explore.expert.whyLine")}
          </button>
        )}
      </div>
      {keeping && (
        <form
          className="flex gap-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            void act("keep", reason.trim() ? { reason: reason.trim() } : {});
          }}
        >
          <input
            aria-label={t("explore.expert.whyKeep")}
            placeholder={t("explore.expert.whyKeep")}
            value={reason}
            onChange={(event) => {
              setReason(event.target.value);
            }}
            className="min-w-0 flex-1 rounded-lg border border-border bg-card px-2 py-1 text-[12.5px]"
          />
          <Button size="xs" type="submit">
            {t("explore.expert.leave")}
          </Button>
        </form>
      )}
      {problem && <p className="text-[12px] text-destructive">{problem}</p>}
    </div>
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
