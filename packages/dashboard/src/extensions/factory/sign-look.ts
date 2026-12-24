// The status sign on a card in Building, in words and colour: what the
// builder is doing (always in words, so it reads without the colour), where
// the card is built, and the whole sentence for the hover. Kept apart from
// the component so it is checked on its own.

import type { TFunction } from "i18next";

import type { BuildSign } from "../../api/schemas/build-sign.ts";

export type Tint = "blue" | "amber" | "grey" | "red" | "green";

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

// Why a card pauses, from the server's reason: the same words the card's
// comment uses. A pause written before the reason was kept has none.
export type PauseReason = NonNullable<BuildSign["reason"]>;

// "Paused: <reason>. Carries on by itself at about 17:45", or without the
// reason when the pause did not keep one.
export function pauseLine(
  pause: { reason: PauseReason | null; until: string | null },
  t: TFunction,
  time: (iso: string | null) => string = clock,
): string {
  if (pause.until === null) return t("factory.sign.paused");
  const at = time(pause.until);
  return pause.reason
    ? t("factory.pause.line", {
        reason: t(`factory.pause.reason.${pause.reason}`),
        time: at,
      })
    : t("factory.pause.lineNoReason", { time: at });
}

export type SignWords = {
  tint: Tint;
  // The few words on the card: "Checks", "Stuck" …
  label: string;
  // Where it is built: "This computer", or "Michele's Mac, SebastianoDruda".
  where: string;
  // The whole sentence, for the hover.
  why: string;
};

export function whereBuilt(
  sign: Pick<BuildSign, "here" | "computer" | "account">,
  t: TFunction,
): string {
  if (sign.here) return t("factory.sign.here");
  const parts = [sign.computer, sign.account].filter(
    (part): part is string => part !== null && part !== "",
  );
  return parts.length > 0 ? parts.join(", ") : t("factory.sign.elsewhere");
}

function labelOf(
  sign: BuildSign,
  t: TFunction,
  time: (iso: string | null) => string,
): string {
  if (sign.state === "building" && sign.step)
    return sign.session
      ? t("factory.sign.session", {
          step: sign.step,
          n: sign.session.n,
          of: sign.session.of,
        })
      : sign.step;
  if (sign.state === "paused") return pauseLine(sign, t, time);
  return t(`factory.sign.${sign.state}`);
}

export function signWords(
  sign: BuildSign,
  t: TFunction,
  time: (iso: string | null) => string = clock,
): SignWords {
  const where = whereBuilt(sign, t);
  // The last sign of life says a card built on another computer is alive;
  // on this one the builder is right here.
  const lastSign =
    !sign.here && ["building", "asks"].includes(sign.state) && sign.last
      ? ` ${t("factory.sign.lastSign", { time: time(sign.last) })}`
      : "";
  return {
    tint: TINTS[sign.state],
    label: labelOf(sign, t, time),
    where,
    // A pause that says why has its own sentence.
    why:
      t(
        sign.state === "paused" && sign.reason
          ? "factory.sign.why.pausedFor"
          : `factory.sign.why.${sign.state}`,
        {
          // In the middle of a sentence "This computer" reads as "this computer"
          // ("auf diesem Computer" in German).
          where: sign.here ? t("factory.sign.hereInSentence") : where,
          step: sign.step ?? "",
          since: time(sign.since),
          last: time(sign.last),
          until: time(sign.until),
          reason: sign.reason ? t(`factory.pause.reason.${sign.reason}`) : "",
        },
      ) + lastSign,
  };
}
