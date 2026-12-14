// A hand-off is quiet: no progress screen. When it is done the window or
// page closes, and this toast says where the card is, with a link to it.
// The same card told twice (by the button and by the page seeing the
// exploration closed) is one toast: it has an id of its own.

import type { TFunction } from "i18next";
import { Link } from "react-router";
import { toast } from "sonner";

// Where the card is on the Build page: its panel opens.
const cardAddress = (number: number) => `/build?open=${String(number)}`;

export function toastHandedOff(number: number, t: TFunction) {
  toast(t("explore.handedToast", { number }), {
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
export type HandedOffAnswer = { issue?: number } | null;

export function toastAnswer(made: HandedOffAnswer, t: TFunction): boolean {
  if (typeof made?.issue !== "number") return false;
  toastHandedOff(made.issue, t);
  return true;
}
