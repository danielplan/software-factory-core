// What a card in Review was not seen to do, under its answer: each thing in
// the product's words, why in a few words, and how to try it yourself. With
// an answer it is folded ("1 of 8 not seen"), open while the owner is to try
// it first (review-answer.tsx); a card with no answer (no feature check)
// shows it in a box of its own, and Merge asks first while there is any
// (pull-request.tsx). What the check did not check is a short list of its
// own: no promise of the card, and nothing Merge asks about.

import { ChevronRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { CardPanel } from "@/api/schemas/factory";
import { Markdown } from "@/components/markdown";

export function NotSeenList({ panel }: Readonly<{ panel: CardPanel }>) {
  const t = useTranslation().t;
  const { answer, notSeen } = panel;
  if (notSeen.length === 0) return null;
  const items = (
    <ul className="grid gap-3">
      {notSeen.map((one, at) => (
        <li
          key={`${String(at)}-${one.what}`}
          className="grid gap-1 text-[13px] break-words"
        >
          <p className="font-medium">{one.what}</p>
          {one.why && <p className="text-muted-foreground">{one.why}</p>}
          {one.tryIt && (
            <p>
              <span className="font-medium">{t("factory.proof.tryIt")}: </span>
              {one.tryIt}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
  if (answer) {
    const of = panel.proof?.promises.length ?? null;
    return (
      <details
        aria-label={t("factory.proof.notSeenTitle")}
        open={answer.kind === "try-first"}
        className="group grid gap-3 rounded-xl border p-4"
      >
        <summary className="flex cursor-pointer list-none items-start gap-2 font-semibold">
          <ChevronRight
            aria-hidden
            className="mt-0.5 size-4 flex-none transition-transform group-open:rotate-90"
          />
          <span className="grid flex-1 gap-0.5">
            <span>{t("factory.proof.notSeenTitle")}</span>
            <span className="text-[13px] font-medium text-muted-foreground">
              {of === null
                ? t("factory.chip.notSeenAlone", { count: notSeen.length })
                : t("factory.chip.notSeen", { count: notSeen.length, of })}
            </span>
          </span>
        </summary>
        <div className="mt-3">{items}</div>
      </details>
    );
  }
  return (
    <section
      aria-label={t("factory.proof.notSeenTitle")}
      className="grid gap-3 rounded-xl border border-warning/40 bg-warning/[0.07] p-4"
    >
      <div className="grid gap-0.5">
        <h3 className="font-semibold">{t("factory.proof.notSeenTitle")}</h3>
        <p className="text-[13px] text-muted-foreground">
          {t("factory.proof.notSeenIntro")}
        </p>
      </div>
      {items}
    </section>
  );
}

export function NotCheckedList({ panel }: Readonly<{ panel: CardPanel }>) {
  const t = useTranslation().t;
  if (panel.notChecked.length === 0) return null;
  return (
    <section
      aria-label={t("factory.proof.notCheckedTitle")}
      className="grid gap-3 rounded-xl border p-4"
    >
      <div className="grid gap-0.5">
        <h3 className="font-semibold">{t("factory.proof.notCheckedTitle")}</h3>
        <p className="text-[13px] text-muted-foreground">
          {t("factory.proof.notCheckedIntro")}
        </p>
      </div>
      <ul className="grid list-disc gap-1.5 pl-5">
        {panel.notChecked.map((line, at) => (
          <li
            key={`${String(at)}-${line}`}
            className="text-[13px] break-words"
          >
            <Markdown text={line} />
          </li>
        ))}
      </ul>
    </section>
  );
}
