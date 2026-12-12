// The status sign on a card in Building, in words and colour: what the
// builder is doing (always in words, so it reads without the colour), where
// the card is built, and the whole sentence for the hover. Kept apart from
// the component so it is checked on its own.

import type { TFunction } from "i18next";

import type { BuildSign } from "../../api/schemas/build-sign.ts";

export type Tint = "blue" | "amber" | "grey" | "red";

export const TINTS: Record<BuildSign["state"], Tint> = {
  building: "blue",
  asks: "amber",
  paused: "amber",
  held: "grey",
  stuck: "red",
  "no-sign": "amber",
};

// A time as people read it ("14:02"), in their language.
export const clock = (iso: string | null): string =>
  iso === null
    ? ""
    : new Date(iso).toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
      });

export type SignWords = {
  tint: Tint;
  // The few words on the card: "Building · Checks", "Stuck" …
  label: string;
  // Where it is built: "This computer", or "Michele's Mac · SebastianoDruda".
  where: string;
  // The whole sentence, for the hover.
  why: string;
};

export function whereBuilt(sign: BuildSign, t: TFunction): string {
  if (sign.here) return t("factory.sign.here");
  const parts = [sign.computer, sign.account].filter(
    (part): part is string => part !== null && part !== "",
  );
  return parts.length > 0 ? parts.join(" · ") : t("factory.sign.elsewhere");
}

function labelOf(sign: BuildSign, t: TFunction): string {
  if (sign.state === "building" && sign.step) {
    const step = sign.session
      ? t("factory.sign.session", {
          step: sign.step,
          n: sign.session.n,
          of: sign.session.of,
        })
      : sign.step;
    return t("factory.sign.buildingStep", { step });
  }
  if (sign.state === "paused" && sign.until)
    return t("factory.sign.pausedUntil", { time: clock(sign.until) });
  return t(`factory.sign.${sign.state}`);
}

export function signWords(
  sign: BuildSign,
  t: TFunction,
  time: (iso: string | null) => string = clock,
): SignWords {
  const where = whereBuilt(sign, t);
  return {
    tint: TINTS[sign.state],
    label: labelOf(sign, t),
    where,
    why: t(`factory.sign.why.${sign.state}`, {
      // In the middle of a sentence "This computer" reads as "this computer"
      // ("auf diesem Computer" in German).
      where: sign.here ? t("factory.sign.hereInSentence") : where,
      step: sign.step ?? "",
      since: time(sign.since),
      last: time(sign.last),
      until: time(sign.until),
    }),
  };
}
