// Merge from the opened card: the call, the ask that comes first when the
// card's answer says to look before merging, and the server's refusal. Used
// by the answer on top (review-answer.tsx) and by the pull request's own
// button on a card with no answer (pull-request.tsx).

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { Button } from "@/components/ui/button";

// `asks`: the lines Merge says before it merges, none when it merges at once.
export function useMerge(
  number: number,
  asks: string[],
  onMerged: () => unknown,
) {
  const [problem, setProblem] = useState<string | null>(null);
  // Merge asks first, and the server wants `anyway`.
  const [asking, setAsking] = useState(false);
  // Until the server has answered and the card is read again: the buttons
  // spin and take no second press.
  const [busy, setBusy] = useState(false);
  const merge = (anyway: boolean) => {
    setAsking(false);
    setBusy(true);
    post("/api/kobble/factory/merge", anyway ? { number, anyway } : { number })
      .then(
        async () => {
          setProblem(null);
          post("/api/work/refresh").catch(() => undefined);
          await onMerged();
        },
        (error: unknown) => {
          setProblem(messageOf(error));
        },
      )
      .finally(() => {
        setBusy(false);
      });
  };
  return {
    busy,
    press: () => {
      if (asks.length > 0) setAsking(true);
      else merge(false);
    },
    ask: asking ? (
      <MergeAsk
        lines={asks}
        onYes={() => {
          merge(true);
        }}
        onCancel={() => {
          setAsking(false);
        }}
      />
    ) : null,
    problem,
  };
}

// What Merge asks while something is not proven: the lines, then Merge anyway
// or Cancel.
function MergeAsk({
  lines,
  onYes,
  onCancel,
}: Readonly<{ lines: string[]; onYes: () => void; onCancel: () => void }>) {
  const t = useTranslation().t;
  return (
    <div
      role="alertdialog"
      aria-label={t("factory.proof.ask")}
      className="grid gap-2 rounded-xl border border-warning/40 bg-warning/[0.07] p-3 text-[13px]"
    >
      <p className="font-medium">{t("factory.proof.ask")}</p>
      <ul className="list-disc pl-5">
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button size="pill" onClick={onYes}>
          {t("factory.proof.anyway")}
        </Button>
        <Button size="pill" variant="outline" onClick={onCancel}>
          {t("factory.proof.cancel")}
        </Button>
      </div>
    </div>
  );
}
