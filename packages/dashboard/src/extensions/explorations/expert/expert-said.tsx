// The Expert in the exploration's chat. A point comes in as a raised hand:
// one quiet line, "Expert has a thought about prototype A", never a full
// message, so it does not interrupt. Pressing it shows the thing on the
// board (rung, as when Doodle points) and opens the point under the line:
// the hole in one plain sentence, what it suggests, and two answers,
// Change it (Tinker takes it as a change) and Leave it (with an optional
// reason, which may become a house rule); Why opens in place. Once
// decided, the line says what was done. Its answer when asked (@Expert)
// stays a short message quoting what it answers.

import { Hand } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, messageOf, post } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { Message } from "@/components/ui/message";

import { MemberAvatar } from "../member-avatar";
import { QuietLine } from "../quiet-line";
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

function face(size: number) {
  return <KoboldHead size={size} hat={EXPERT.hat} color={EXPERT.color} />;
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
  let line: string;
  if (point.state !== "open") line = t(`explore.expert.state.${point.state}`);
  else if (point.prototype)
    line = t("explore.expert.hand", { key: point.prototype });
  else line = t("explore.expert.handPlain");
  return (
    <div className="grid gap-1 self-start">
      <QuietLine
        face={face(18)}
        name={t("explore.expert.name")}
        color={EXPERT.color}
        open={open}
        onPress={() => {
          if (!open && thing) show(thing);
          setOpen((now) => !now);
        }}
      >
        {raised && (
          <Hand
            aria-hidden
            className="mr-1 inline size-3 -translate-y-px"
            style={{ color: EXPERT.color }}
          />
        )}
        {line}
      </QuietLine>
      {open && (
        <PointBody id={page.exploration.id} text={said.text} point={point} />
      )}
    </div>
  );
}

// The point, opened: the hole, what it suggests, the answers.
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
    <div className="ml-[34px] grid max-w-[85%] gap-1.5 rounded-xl rounded-tl-md bg-[#f7f4fe] px-3 py-2 text-[12.5px]">
      <p className="text-foreground">{hole}</p>
      <p className="text-[12px] text-muted-foreground">
        {t("explore.expert.suggests", { fix: point.todo })}
      </p>
      {whyOpen && why && (
        <p className="text-[12px] text-muted-foreground">{why}</p>
      )}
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
        <p className="text-[12px] text-muted-foreground">{point.reason}</p>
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
            className="ml-1 text-[12px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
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
  const t = useTranslation().t;
  const { reply } = said;
  return (
    <Message className="max-w-[94%] text-[12.5px]">
      <MemberAvatar>{face(26)}</MemberAvatar>
      <div className="grid min-w-0 gap-1 rounded-xl rounded-tl-md bg-[#f7f4fe] px-3 py-2">
        <span
          className="text-[11px] font-semibold"
          style={{ color: EXPERT.color }}
        >
          {t("explore.expert.name")}
        </span>
        {reply && (
          <p className="border-l-2 border-border pl-2 text-[12px] text-muted-foreground">
            {reply.quote}
          </p>
        )}
        <div className="text-foreground">
          <Markdown text={said.text} />
        </div>
      </div>
    </Message>
  );
}
