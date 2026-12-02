// Which look the Reviews panel shows: closed, all of them, or one (from a
// card on the board, or a raised hand).

import { createContext, useContext, useMemo, useState } from "react";

type PanelState = {
  open: boolean;
  focus: string | null;
  show: (review?: string | null) => void;
  close: () => void;
};

const Panel = createContext<PanelState>({
  open: false,
  focus: null,
  show: () => {},
  close: () => {},
});

export function ReviewsPanelProvider({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [state, setState] = useState<{ open: boolean; focus: string | null }>({
    open: false,
    focus: null,
  });
  const value = useMemo<PanelState>(
    () => ({
      ...state,
      show: (review = null) => {
        setState({ open: true, focus: review });
      },
      close: () => {
        setState({ open: false, focus: null });
      },
    }),
    [state],
  );
  return <Panel.Provider value={value}>{children}</Panel.Provider>;
}

export const useReviewsPanel = () => useContext(Panel);
