// A hand-off is quiet: no progress screen. When it is done the window or
// page closes, and this toast says where the card is, with a link to it.
// The same card told twice (by the button and by the page seeing the
// exploration closed) is one toast: it has an id of its own.

import type { TFunction } from "i18next";
import { Link } from "react-router";
import { toast } from "sonner";

// Where the card is on the Build page: its panel opens.
const cardAddress = (number: number) => `/build?open=${String(number)}`;

// Where the card is, as far as the caller knows: in To do (a hand-off just
// made), already with the builder (the hand-off left it as it was), or not
// known (the page saw the exploration closed: the card may have moved on).
type Where = "todo" | "building" | "unknown";

function toastWords(where: Where, number: number, t: TFunction): string {
  if (where === "todo") return t("explore.handedToast", { number });
  if (where === "building") return t("explore.handedToastBuilding", { number });
  return t("explore.handedToastSeen", { number });
}

export function toastHandedOff(
  number: number,
  t: TFunction,
  where: Where = "unknown",
) {
  toast(toastWords(where, number, t), {
    id: `handed-off-${String(number)}`,
    duration: 8000,
    action: (
      <Link
        to={cardAddress(number)}
        className="ml-auto flex-none text-[13px] font-semibold text-blue hover:underline"
      >
        {t("explore.handedToastLink")}
      </Link>
    ),
  });
}

// What the hand-off route answers with (the card's number as `issue`): the
// toast, and whether there was a card to tell.
// `leftAlone` names the cards the hand-off did not write because the builder
// has them.
export type HandedOffAnswer = {
  issue?: number;
  leftAlone?: { number: number; stage: string | null }[];
} | null;

export function toastAnswer(made: HandedOffAnswer, t: TFunction): boolean {
  if (typeof made?.issue !== "number") return false;
  const issue = made.issue;
  const building = made.leftAlone?.some(
    (one) => one.number === issue && one.stage !== "todo",
  );
  toastHandedOff(issue, t, building ? "building" : "todo");
  return true;
}
