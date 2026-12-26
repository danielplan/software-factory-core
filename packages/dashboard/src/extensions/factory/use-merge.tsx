// Merge from a card: the call, the ask that comes first when Try it's word
// says to look before merging (verdict-sign.ts), and the server's refusal.
// Used by the card in Review and by its opened panel (review-box.tsx).

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { Button } from "@/components/ui/button";

import type { Ask } from "./verdict-sign";

// `ask`: what Merge says before it merges; null when it merges at once.
export function useMerge(
  number: number,
  ask: Ask | null,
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
      if (ask) setAsking(true);
      else merge(false);
    },
    ask:
      asking && ask ? (
        <MergeAsk
          ask={ask}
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

// What Merge asks first: why, then Merge anyway or Cancel.
function MergeAsk({
  ask,
  onYes,
  onCancel,
}: Readonly<{ ask: Ask; onYes: () => void; onCancel: () => void }>) {
  const t = useTranslation().t;
  return (
    <div
      role="alertdialog"
      aria-label={ask.title}
      className="grid gap-2 rounded-xl border border-warning/40 bg-warning/[0.07] p-3 text-[13px]"
    >
      <p className="font-medium">{ask.title}</p>
      {ask.lines.length > 0 && (
        <ul className="list-disc pl-5">
          {ask.lines.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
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
