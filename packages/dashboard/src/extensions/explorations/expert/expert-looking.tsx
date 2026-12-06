// What the Expert was asked to look at from a button (a card on the board,
// or the whole board), while it looks: the card glows and a light reads down
// it, the button says it is looking, and the chat says what it looks at.
// Asked here, it is looking until the page says the Expert has stopped
// thinking (or, if it never started, after a while).

import {
  createContext,
  type ReactNode,
  use,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

// A card's id, or "board" for all of them.
export type Asked = { thing: string; title: string | null };

const NEVER_STARTED_MS = 20_000;

const Looking = createContext<{
  asked: Asked | null;
  ask: (asked: Asked | null) => void;
}>({ asked: null, ask: () => undefined });

export function ExpertLookingProvider({
  thinking,
  children,
}: Readonly<{ thinking: boolean; children: ReactNode }>) {
  const [asked, ask] = useState<Asked | null>(null);
  const started = useRef(false);
  // Once it has thought and stopped, it is done; one that never starts is
  // let go after a while.
  useEffect(() => {
    if (!asked) {
      started.current = false;
      return;
    }
    if (thinking) {
      started.current = true;
      return;
    }
    if (started.current) {
      ask(null);
      return;
    }
    const late = window.setTimeout(() => {
      ask(null);
    }, NEVER_STARTED_MS);
    return () => {
      window.clearTimeout(late);
    };
  }, [asked, thinking]);
  const value = useMemo(() => ({ asked, ask }), [asked]);
  return <Looking value={value}>{children}</Looking>;
}

export function useExpertAsk() {
  return use(Looking);
}

// Whether the Expert is looking at this card now (asked about it, or about
// the whole board).
export function useExpertLooksAt(thing: string, kind: string): boolean {
  const { asked } = use(Looking);
  if (!asked) return false;
  if (asked.thing === "board") return kind === "choice" || kind === "prototype";
  return asked.thing === thing;
}
