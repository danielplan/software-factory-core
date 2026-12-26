// Full screen: which card's app fills the page, and whether the talk is
// beside it. The exploration's page holds it (its bar goes away, the talk
// stays); the card draws the view (full-screen.tsx).

import { createContext, useContext, useMemo, useState } from "react";

export type FullScreen = {
  // The key of the card shown, none when the board shows.
  key: string | null;
  talk: boolean;
  open: (key: string) => void;
  close: () => void;
  setTalk: (shown: boolean) => void;
};

const NONE: FullScreen = {
  key: null,
  talk: true,
  open: () => undefined,
  close: () => undefined,
  setTalk: () => undefined,
};

export const FullScreenContext = createContext<FullScreen>(NONE);

export const useFullScreen = () => useContext(FullScreenContext);

// On a phone it opens with the talk hidden.
export const onPhone = () => window.matchMedia("(max-width: 639px)").matches;

export function useFullScreenState(): FullScreen {
  const [key, setKey] = useState<string | null>(null);
  const [talk, setTalk] = useState(true);
  return useMemo(
    () => ({
      key,
      talk,
      open: (next: string) => {
        setTalk(!onPhone());
        setKey(next);
      },
      close: () => {
        setKey(null);
        setTalk(true);
      },
      setTalk,
    }),
    [key, talk],
  );
}
