// What a card says about Try it's word: the words, their tint, and what Merge
// asks first. Kept apart from the components so it is checked on its own.

import type { TFunction } from "i18next";

import type { FactoryCard } from "../../api/schemas/factory.ts";

export type Proven = NonNullable<FactoryCard["proven"]>;
export type TryWord = NonNullable<FactoryCard["verdict"]>;

export type Sign = { tone: "good" | "look" | "broken"; words: string };

// Whether something on the page was ticked: without it, a card that works
// waits for a person all the same.
const seen = (proven: Proven | null) =>
  proven !== null && proven.open.length < proven.total;

function triedWords(t: TFunction, open: number, total: number): string {
  return open > 0
    ? t("factory.review.notTried", { count: open })
    : t("factory.review.allTried", { count: total });
}

function worksSign(t: TFunction, proven: Proven | null): Sign {
  const open = proven?.open.length ?? 0;
  return {
    tone: seen(proven) ? "good" : "look",
    words:
      open > 0
        ? t("factory.review.worksNotTried", { count: open })
        : t("factory.review.works"),
  };
}

// The sign of a card in Review; null when there is nothing to say.
export function reviewSign(
  t: TFunction,
  proven: Proven | null,
  verdict: TryWord | null,
): Sign | null {
  if (verdict?.word === "broken")
    return { tone: "broken", words: t("factory.review.brokenShort") };
  if (verdict?.word === "needs you")
    return { tone: "look", words: t("factory.review.needsYou") };
  if (verdict?.word === "works") return worksSign(t, proven);
  if (!proven) return null;
  return {
    tone: proven.open.length > 0 ? "look" : "good",
    words: triedWords(t, proven.open.length, proven.total),
  };
}

// The sign of a merged card: only what was left open.
export function doneSign(
  t: TFunction,
  proven: Proven | null,
  verdict: TryWord | null,
): Sign | null {
  const open = proven?.open.length ?? 0;
  if (open === 0) return null;
  return {
    tone: "good",
    words:
      verdict?.word === "works"
        ? t("factory.review.worksNotTried", { count: open })
        : t("factory.review.notTried", { count: open }),
  };
}

export type Ask = { title: string; lines: string[] };

// What Merge asks first: only for a card that needs a person or is broken.
export function askBeforeMerge(
  t: TFunction,
  proven: Proven | null,
  verdict: TryWord | null,
): Ask | null {
  const open = proven?.open ?? [];
  if (verdict?.word === "broken")
    return { title: t("factory.proof.askBroken"), lines: open };
  if (verdict?.word === "needs you")
    return {
      title: t("factory.proof.askNeedsYou"),
      lines: verdict.say ? [verdict.say] : open,
    };
  return null;
}
