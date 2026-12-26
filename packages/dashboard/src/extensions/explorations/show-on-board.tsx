// Showing a thing on the board from the chat: a quiet line in the chat
// (the Expert's raised hand, Doodle's "Changed A") moves the board to the
// thing it is about and rings it, as when Doodle points at it. What the
// chat shows last wins over what Doodle pointed at before.

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

import type { ExplorationPage } from "@/api/client";
import { runsApp } from "./running.ts";

type Pointed = { thing: string; times: number } | null;

const Shown = createContext<{
  shown: Pointed;
  show: (thing: string) => void;
}>({ shown: null, show: () => undefined });

export function ShowOnBoardProvider({
  children,
}: Readonly<{ children: ReactNode }>) {
  const [shown, setShown] = useState<Pointed>(null);
  const show = useCallback((thing: string) => {
    setShown((now) => ({ thing, times: (now?.times ?? 0) + 1 }));
  }, []);
  const value = useMemo(() => ({ shown, show }), [shown, show]);
  return <Shown.Provider value={value}>{children}</Shown.Provider>;
}

export function useShowOnBoard(): (thing: string) => void {
  return useContext(Shown).show;
}

// What the board points at: what the chat showed last, else Doodle's. Its
// count runs on from Doodle's, so each new pointing moves the board.
export function usePointed(page: ExplorationPage): Pointed {
  const { shown } = useContext(Shown);
  const doodle = page.talk.pointed ?? { thing: null, times: 0 };
  const chat = shown ?? { thing: null, times: 0 };
  const [seen, setSeen] = useState({ doodle: doodle.times, at: 0 });
  // Doodle pointing again takes the board back.
  if (doodle.times !== seen.doodle)
    setSeen({ doodle: doodle.times, at: chat.times });
  const chatLatest = chat.times > seen.at;
  const thing = chatLatest ? chat.thing : doodle.thing;
  const times = doodle.times + (chatLatest ? chat.times : 0);
  // The same object while nothing changes, so the board does not redraw.
  return useMemo(
    () => (thing === null ? null : { thing, times }),
    [thing, times],
  );
}

// The thing on the board a prototype key names.
export function prototypeThing(
  page: ExplorationPage,
  key: string,
): string | null {
  const thing = page.board.things.find(
    (one) => runsApp(one) && one.key === key,
  );
  return thing?.id ?? null;
}
