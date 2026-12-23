// Keeps what every sketch on the board needs (sketch-widths.ts), and the
// screen's width, so a card on a phone is as wide as the screen.

import {
  type ReactNode,
  useCallback,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

import {
  cardWidthOf,
  type SketchNeed,
  SketchWidthsContext,
} from "./sketch-widths";

const onResize = (changed: () => void) => {
  window.addEventListener("resize", changed);
  return () => {
    window.removeEventListener("resize", changed);
  };
};

export function SketchWidthsProvider({
  children,
}: Readonly<{ children: ReactNode }>) {
  const [needs, setNeeds] = useState<ReadonlyMap<string, SketchNeed>>(
    new Map(),
  );
  const screen = useSyncExternalStore(onResize, () => window.innerWidth);
  const say = useCallback((id: string, one: SketchNeed | null) => {
    setNeeds((now) => {
      const was = now.get(id);
      if (was?.need === one?.need && was?.way === one?.way) return now;
      const next = new Map(now);
      if (one) next.set(id, one);
      else next.delete(id);
      return next;
    });
  }, []);
  const widths = useMemo(
    () => ({ widthOf: (id: string) => cardWidthOf(needs, id, screen), say }),
    [needs, screen, say],
  );
  return <SketchWidthsContext value={widths}>{children}</SketchWidthsContext>;
}
