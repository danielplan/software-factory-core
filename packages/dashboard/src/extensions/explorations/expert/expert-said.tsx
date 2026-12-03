// The Expert's message in the exploration's chat: its face and name, the
// point with its area and what to do, and the team's buttons: Fix it
// (Tinker takes it as a change), Keep it (with an optional reason, which
// may become a house rule) and Why? (the Expert answers as a reply quoting
// the point); once decided, what was done. The smaller notes are folded
// under it. Its answer to Why? quotes the point it is about.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, messageOf, post } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { AreaTag } from "./area-tag";
import { EXPERT, type Point } from "./expert-face";

type Said = ExplorationPage["talk"]["messages"][number];

export function ExpertSaid({ id, said }: Readonly<{ id: string; said: Said }>) {
  const t = useTranslation().t;
  const { point, reply } = said;
  return (
    <div className="flex max-w-[94%] items-start gap-2 self-start">
      <KoboldHead
        size={26}
        hat={EXPERT.hat}
        color={EXPERT.color}
        className="mt-0.5 flex-none"
      />
      <div
        className={cn(
          "grid min-w-0 gap-1 rounded-xl rounded-tl-md bg-[#f7f4fe] px-3 py-2",
          point?.state === "kept" && "opacity-60",
        )}
      >
        <span
          className="text-[11px] font-semibold"
          style={{ color: EXPERT.color }}
        >
          {t("explore.expert.name")}
        </span>
        {reply && (
          <p className="border-l-2 border-border pl-2 text-[12px] text-muted-foreground">
            {reply.quote.length > 80
              ? `${reply.quote.slice(0, 80)}…`
              : reply.quote}
          </p>
        )}
        {point ? (
          <PointBody id={id} text={said.text} point={point} />
        ) : (
          <div className="text-foreground">
            <Markdown text={said.text} />
          </div>
        )}
      </div>
    </div>
  );
}

function PointBody({
  id,
  text,
  point,
}: Readonly<{ id: string; text: string; point: Point }>) {
  const t = useTranslation().t;
  return (
    <>
      <p className="text-foreground">
        <AreaTag area={point.area} />
        {text}
      </p>
      <p className="text-muted-foreground">{point.todo}</p>
      {point.state === "open" ? (
        <Acts id={id} point={point} />
      ) : (
        <p className="mt-1 text-[12px] font-medium">
          {t(`explore.expert.state.${point.state}`)}
          {point.reason ? `: ${point.reason}` : ""}
        </p>
      )}
      {point.source && (
        <p className="text-[11px] text-muted-foreground">
          {t("explore.expert.source", { source: point.source })}
        </p>
      )}
      <Smaller smaller={point.smaller} />
    </>
  );
}

// Fix it, Keep it (with why, optional) and Why?.
function Acts({ id, point }: Readonly<{ id: string; point: Point }>) {
  const t = useTranslation().t;
  const [keeping, setKeeping] = useState(false);
  const [reason, setReason] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const act = (what: "fix" | "keep" | "why", more: object = {}) =>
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
    <div className="mt-1.5 grid gap-1.5">
      <div className="flex flex-wrap gap-1.5">
        <Button size="xs" onClick={() => act("fix")}>
          {t("explore.expert.fix")}
        </Button>
        <Button
          size="xs"
          variant="outline"
          onClick={() => {
            setKeeping((now) => !now);
          }}
        >
          {t("explore.expert.keep")}
        </Button>
        <Button size="xs" variant="outline" onClick={() => act("why")}>
          {t("explore.expert.why")}
        </Button>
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
            {t("explore.expert.keep")}
          </Button>
        </form>
      )}
      {problem && <p className="text-[12px] text-destructive">{problem}</p>}
    </div>
  );
}

// The notes below the bar, folded: "2 smaller notes ▾".
function Smaller({ smaller }: Readonly<{ smaller: Point["smaller"] }>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  if (smaller.length === 0) return null;
  return (
    <div className="mt-1">
      <button
        type="button"
        aria-expanded={open}
        className="text-[12px] text-blue hover:underline"
        onClick={() => {
          setOpen((now) => !now);
        }}
      >
        {t("explore.expert.smaller", { count: smaller.length })}{" "}
        {open ? "▴" : "▾"}
      </button>
      {open && (
        <ul className="mt-1 grid gap-1 border-t border-[#e4dcf7] pt-1.5">
          {smaller.map((one) => (
            <li key={one.what} className="text-[12.5px] text-foreground-2">
              <AreaTag area={one.area} />
              {one.what}{" "}
              <span className="text-muted-foreground">{one.todo}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
