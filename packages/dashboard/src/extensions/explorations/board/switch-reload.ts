// A prototype's frames load their page again when the team switches the
// situation (a push from the factory, so a prototype never has to notice
// a new version of the made-up world itself). The prototype's node says how
// often the situation was switched; a frame takes it as its `key`, so a
// higher number makes a new frame. Polling stays for changes made on other
// devices.

import { createContext, useContext } from "react";

export const SwitchContext = createContext(0);

// The number to use as a frame's `key`.
export function useFrameKey(): number {
  return useContext(SwitchContext);
}
