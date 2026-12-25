// On top of an opened card in Review: how much was proven, and the three
// things to do with it: Merge, Try it (the card's version running in a copy,
// try-it.tsx) and Ask for a change (its field opens right here). Merge asks
// first while something is open; a broken card is not merged.

import {
  CircleAlert,
  CircleCheck,
  CircleQuestionMark,
  FlaskConical,
  GitMerge,
  PencilLine,
  Send,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import type { CardPanel } from "@/api/schemas/factory";
import { Button } from "@/components/ui/button";
import { FIELD_AREA } from "@/lib/field-style";
import { cn } from "@/lib/utils";

import { TryItStatus } from "./try-it";
import { useMerge } from "./use-merge";
import { useTryIt } from "./use-try-it";

const LOOK = {
  open: {
    frame: "border-warning/40 bg-warning/[0.07]",
    Icon: CircleQuestionMark,
  },
  all: { frame: "border-success/40 bg-success/[0.07]", Icon: CircleCheck },
  none: { frame: "border-border bg-ground", Icon: CircleQuestionMark },
  broken: { frame: "border-type-bug/40 bg-type-bug/[0.06]", Icon: CircleAlert },
} as const;

export function ReviewBox({
  panel,
  onSent,
}: Readonly<{ panel: CardPanel; onSent: () => unknown }>) {
  const t = useTranslation().t;
  const { number, proven, broken } = panel;
  const open = proven?.open ?? [];
  const tryIt = useTryIt(number, true);
  const merge = useMerge(number, open, onSent);
  const [changing, setChanging] = useState(false);
  const look = LOOK[lookOf(broken, proven)];
  const canMerge = panel.pullRequest?.canMerge === true && !broken;
  return (
    <section
      aria-label={t("factory.review.title")}
      className={cn("grid gap-3 rounded-xl border p-4", look.frame)}
    >
      <h3 className="flex items-center gap-2 text-base font-semibold">
        <look.Icon aria-hidden className="size-5 flex-none" />
        <Heading proven={proven} broken={broken} />
      </h3>
      <div className="flex flex-wrap items-center gap-2">
        {canMerge && (
          <Button size="pill" busy={merge.busy} onClick={merge.press}>
            <GitMerge aria-hidden />
            {t(merge.busy ? "factory.panel.merging" : "factory.panel.merge")}
          </Button>
        )}
        {tryIt.view?.canRun === true && (
          <Button size="pill" variant="outline" onClick={tryIt.press}>
            <FlaskConical aria-hidden />
            {t("tryIt.button")}
          </Button>
        )}
        <Button
          size="pill"
          variant="outline"
          aria-expanded={changing}
          onClick={() => {
            setChanging(!changing);
          }}
        >
          <PencilLine aria-hidden />
          {t("factory.change.title")}
        </Button>
      </div>
      {merge.ask}
      {merge.problem && (
        <p className="text-[13px] text-destructive">{merge.problem}</p>
      )}
      {changing && <ChangeField number={number} onSent={onSent} />}
      <TryItStatus tryIt={tryIt} />
    </section>
  );
}

function lookOf(
  broken: boolean,
  proven: CardPanel["proven"],
): keyof typeof LOOK {
  if (broken) return "broken";
  if (!proven) return "none";
  return proven.open.length > 0 ? "open" : "all";
}

function Heading({
  proven,
  broken,
}: Readonly<{ proven: CardPanel["proven"]; broken: boolean }>) {
  const t = useTranslation().t;
  if (broken) return t("factory.review.broken");
  if (!proven) return t("factory.review.yours");
  const open = proven.open.length;
  return open > 0
    ? t("factory.review.notProven", { count: open, of: proven.total })
    : t("factory.review.allProven", { count: proven.total });
}

// The owner's words for a change: the card goes back to To do with them.
function ChangeField({
  number,
  onSent,
}: Readonly<{ number: number; onSent: () => unknown }>) {
  const t = useTranslation().t;
  const [text, setText] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const send = () =>
    post("/api/kobble/factory/change", { number, text }).then(
      () => {
        post("/api/work/refresh").catch(() => undefined);
        onSent();
      },
      (error: unknown) => {
        setProblem(messageOf(error));
      },
    );
  return (
    <div className="grid gap-2">
      <textarea
        aria-label={t("factory.change.what")}
        placeholder={t("factory.change.what")}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
        rows={2}
        autoFocus
        className={cn(FIELD_AREA, "resize-y bg-card text-[13px]")}
      />
      {problem && <p className="text-xs text-destructive">{problem}</p>}
      <Button
        size="pill-sm"
        className="w-fit"
        disabled={text.trim() === ""}
        onClick={send}
      >
        <Send aria-hidden />
        {t("factory.change.send")}
      </Button>
    </div>
  );
}
