// Something handed to Bolt, as one small card in a chat (the action card's
// look, with the faces of who hands over and of Bolt, on-its-way.tsx) that
// changes in place: on its way, then what came
// of it, with Open to the card or Try again. A plan handed off shows it in
// the exploration's chat, a signal Sprocket handed on under its answer.

import type { TFunction } from "i18next";
import { ArrowRight, RotateCw } from "lucide-react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { handOffProblem } from "@/i18n/server-texts";
import { cardPath } from "@/lib/routes";

import { OnItsWay } from "./on-its-way";

import type { HandOffState } from "../../../../core/src/kobble/hand-off-state.ts";

// The card's two lines: its title and what there is to know.
function words(
  handOff: HandOffState,
  safe: "plan" | "signal",
  written: number | undefined,
  t: TFunction,
): [string, string] {
  const number = handOff.card ?? 0;
  switch (handOff.state) {
    case "sending":
      return [
        t("support.handOffCard.sendingTitle"),
        written
          ? t("support.handOffCard.written", { number: written })
          : t("support.handOffCard.sending"),
      ];
    case "question":
      return [t("support.handOffCard.questionTitle"), handOff.question ?? ""];
    case "planned":
      return [
        t("support.handOffCard.doneTitle"),
        t("support.handOffCard.planned", { number }),
      ];
    case "failed": {
      const why = handOffProblem(handOff.why ?? "", t)
        .trim()
        .replace(/\.$/, "");
      const kept =
        safe === "plan"
          ? t("support.handOffCard.planSafe")
          : t("support.handOffCard.signalSafe");
      return [
        t("support.handOffCard.failedTitle"),
        why ? `${why}. ${kept}` : kept,
      ];
    }
    default:
      return [
        t("support.handOffCard.doneTitle"),
        doneWords(handOff, number, t),
      ];
  }
}

function doneWords(handOff: HandOffState, number: number, t: TFunction) {
  if (handOff.building) return t("support.handOffCard.building", { number });
  if (handOff.parts)
    return t("support.handOffCard.doneParts", {
      number,
      count: handOff.parts,
    });
  return t("support.handOffCard.done", { number });
}

export function HandOffCard({
  handOff,
  safe = "plan",
  detail,
  written,
  onTryAgain,
}: Readonly<{
  handOff: HandOffState;
  // What is still there when it fails.
  safe?: "plan" | "signal";
  // Which one it is, when the chat holds several.
  detail?: string;
  // The card's number, known before the hand-off ends.
  written?: number;
  // None where it cannot be tried again. A promise back keeps the button
  // busy until it settles.
  onTryAgain?: () => Promise<unknown>;
}>) {
  const t = useTranslation().t;
  const [title, text] = words(handOff, safe, written ?? handOff.card, t);
  const { state, card } = handOff;
  const opens = state !== "sending" && state !== "failed" && card;
  return (
    <figure
      role="status"
      data-hand-off={state}
      className="flex w-full items-center gap-2.5 rounded-2xl border border-border-soft bg-muted px-3 py-2.5 shadow-card motion-safe:animate-rise"
    >
      <OnItsWay state={state} from={safe === "plan" ? "explorer" : "support"} />
      <div className="min-w-0 flex-1 text-[12.5px]">
        <p className="font-medium">{title}</p>
        {/* Two lines kept, so the card is as high on its way as once there. */}
        <p className="min-h-[2lh] break-words text-muted-foreground">{text}</p>
        {detail && <p className="truncate text-faint">{detail}</p>}
      </div>
      {opens ? (
        <Button size="sm" variant="ring" asChild>
          <Link to={cardPath(card)}>
            <ArrowRight aria-hidden className="size-3.5" />
            {/* While the last sheet is in the air there is no room for the
                word: the card keeps its height. */}
            <span className="[.way-flying~a_&]:sr-only">
              {t("support.handOffCard.open")}
            </span>
          </Link>
        </Button>
      ) : null}
      {state === "failed" && onTryAgain && (
        <Button size="sm" variant="ring" onClick={onTryAgain}>
          <RotateCw aria-hidden />
          {t("support.handOffCard.tryAgain")}
        </Button>
      )}
    </figure>
  );
}
