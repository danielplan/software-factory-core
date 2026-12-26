// Which cards a person asked to see the put-away ones under.

import { createContext } from "react";

export const UnfoldedContext = createContext<{
  unfolded: string[];
  toggle: (card: string) => void;
}>({ unfolded: [], toggle: () => undefined });
