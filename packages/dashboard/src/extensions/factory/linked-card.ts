// The card whose panel is open on the Build page. A link to a card
// (`/factory?open=12`, from a hand-off's toast) opens it, also when the page
// is already showing.

import { useState } from "react";
import { useSearchParams } from "react-router";

export function useOpenCard() {
  const linked = Number(useSearchParams()[0].get("open")) || null;
  const [open, setOpen] = useState<number | null>(linked);
  const [seen, setSeen] = useState<number | null>(linked);
  if (linked !== seen) {
    setSeen(linked);
    if (linked) setOpen(linked);
  }
  return [open, setOpen] as const;
}
