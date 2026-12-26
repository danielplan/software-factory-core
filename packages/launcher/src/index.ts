// The launcher: starts, watches and stops the parts of a company's factory.

export { Launcher } from "./launcher.ts";
export { pidsRunningIn, portsRunningIn, runsHere } from "./listener.ts";
export { resolveCommand, stopTree } from "./programs.ts";
export { newPartLight, phoneOf } from "./part-light.ts";
export type { Light, PartView, Problem } from "./part-light.ts";
