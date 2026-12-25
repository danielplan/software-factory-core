// Open or folded, and opened again when somebody asks for what is inside from
// elsewhere on the page (a bug tapped in the ready row).

import { useEffect, useRef, useState } from "react";

export function useAskedOpen(initial: boolean, asked: boolean) {
  const [open, setOpen] = useState(initial || asked);
  const [was, setWas] = useState(asked);
  if (asked !== was) {
    setWas(asked);
    if (asked) setOpen(true);
  }
  return [open, setOpen] as const;
}

// The button of what was asked for: brought into view with the focus on it,
// and then told that it is shown.
export function useShownWhenAsked(asked: boolean, onShown: () => void) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!asked) return;
    button.current?.scrollIntoView({ block: "center" });
    button.current?.focus({ preventScroll: true });
    onShown();
  }, [asked, onShown]);
  return button;
}
