// What full screen's bar says of what happens to the app: Doodle at work and
// what it did, or the app starting over.

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import type { VersionRun } from "@/api/client";

export type Note = { kind: "work" | "done"; text: string };

// How long what is done stays on the bar.
const DONE_MS = 6000;

export function useNote(run: VersionRun | undefined) {
  const t = useTranslation().t;
  const making = run?.making === true;
  // Start over was pressed: its starting is said.
  const [over, setOver] = useState(false);
  const [done, setDone] = useFlash();
  useChanged(making, (now) => {
    if (!now) setDone(run?.said?.done ?? null);
  });
  useChanged(run?.state === "starting", (now) => {
    if (now || !over) return;
    setOver(false);
    if (run?.state === "running") setDone(t("explore.full.startedOver"));
  });
  let note: Note | null = done === null ? null : { kind: "done", text: done };
  if (making)
    note = {
      kind: "work",
      text: run.said?.doing ?? t("explore.board.stillMade"),
    };
  if (over) note = { kind: "work", text: t("explore.full.startingOver") };
  return {
    note,
    startingOver: () => {
      setOver(true);
    },
  };
}

// Words that go away after a while.
function useFlash() {
  const [words, setWords] = useState<string | null>(null);
  useEffect(() => {
    if (words === null) return;
    const timer = setTimeout(() => {
      setWords(null);
    }, DONE_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [words]);
  return [words, setWords] as const;
}

// Calls back when the value changes, while it is drawn.
function useChanged(value: boolean, changed: (now: boolean) => void) {
  const [seen, setSeen] = useState(value);
  if (seen === value) return;
  setSeen(value);
  changed(value);
}
