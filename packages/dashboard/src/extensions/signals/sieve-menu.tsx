// A thing's ⋯ menu, as the agreed sketch draws it: the other kinds it can
// be moved to, and Dismiss. It opens above the button and closes on a
// press outside it or Escape.

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import type { SortGroup } from "@/api/schemas/signals";

import { Icon } from "./sieve-bits";

export type MenuAct = SortGroup["kind"] | "dismiss";

const KINDS: SortGroup["kind"][] = ["handoff", "explore", "later"];

export function ThingMenu({
  kind,
  disabled,
  onPick,
}: Readonly<{
  kind: SortGroup["kind"];
  disabled: boolean;
  onPick: (act: MenuAct) => void;
}>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const outside = (event: MouseEvent) => {
      if (!box.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  const acts: MenuAct[] = [...KINDS.filter((one) => one !== kind), "dismiss"];
  return (
    <span ref={box}>
      <button
        type="button"
        title={t("signals.sieve.more")}
        aria-label={t("signals.sieve.more")}
        aria-expanded={open}
        disabled={disabled}
        onClick={() => {
          setOpen(!open);
        }}
        className="grid size-[34px] place-items-center rounded-full text-muted-foreground hover:bg-hover hover:text-foreground"
      >
        <Icon name="more" />
      </button>
      {open && (
        <span
          role="menu"
          className="absolute right-0 bottom-[42px] z-[5] block min-w-[170px] rounded-[12px] border border-border bg-white p-[5px] shadow-[0_8px_24px_#14182414]"
        >
          {acts.map((act) => (
            <button
              key={act}
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false);
                onPick(act);
              }}
              className="flex w-full items-center gap-2 rounded-[8px] px-2.5 py-[7px] text-left text-[13.5px] text-[#3a4050] hover:bg-hover hover:text-foreground"
            >
              <Icon name={act} />
              {t(`signals.sieve.menu.${act}`)}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}
