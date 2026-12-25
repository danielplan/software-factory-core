// The Plan button in the top bar: it swaps the board for the plan (and back).
// It shows for a moment when Doodle has written something in the plan.

import { ClipboardList, Kanban } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";

const SHOWN_MS = 4000;

export function PlanSwitch({
  plan,
  showing,
  onSwitch,
}: Readonly<{ plan: string; showing: boolean; onSwitch: () => void }>) {
  const t = useTranslation().t;
  const written = useJustWritten(plan);
  const Icon = showing ? Kanban : ClipboardList;
  return (
    <Button variant="ring" size="pill-sm" onClick={onSwitch}>
      <Icon aria-hidden />
      <span className="max-sm:sr-only">
        {showing ? t("explore.card.back") : t("explore.card.open")}
      </span>
      {written && !showing && (
        <span className="inline-flex items-center">
          <span
            aria-hidden
            className="size-2 rounded-full bg-[var(--merged)] motion-safe:animate-pulse"
          />
          <span className="sr-only">{t("explore.card.written")}</span>
        </span>
      )}
    </Button>
  );
}

// True for a moment after the plan's text changed.
function useJustWritten(plan: string): boolean {
  const [written, setWritten] = useState(false);
  const before = useRef(plan);
  useEffect(() => {
    if (before.current === plan) return;
    before.current = plan;
    setWritten(true);
    const timer = setTimeout(() => {
      setWritten(false);
    }, SHOWN_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [plan]);
  return written;
}
