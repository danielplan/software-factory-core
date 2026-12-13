// How a build of a prototype starts: at once when nothing else is built in
// the exploration, else in line (build-line.ts), shown as waiting its turn
// meanwhile. Once it is its turn it shows as starting, the chat is told
// (Doodle's build message), and a build that fails says why.

import type { Board } from "@software-factory/core";

import type { PrototypeMode } from "../../prototypes/mode.ts";
import type { BuildLine } from "./build-line.ts";
import type { Told } from "./made.ts";
import { makingFailed } from "./making-failed.ts";

export type BuildOn = {
  mode: PrototypeMode;
  line: BuildLine;
  told: Told;
  // The exploration's board now, for a build that waited.
  board: () => Board;
  // Marks the prototype on the board as being made, or not any more.
  mark: (now: { making?: boolean }) => void;
  // The build itself, on the board given.
  making: (board: Board) => Promise<void>;
};

export function startBuild(
  on: BuildOn,
  [exploration, key]: [string, string],
  board: Board,
  change: string | undefined,
): "now" | "inLine" {
  on.mode.set(exploration, key, {
    making: true,
    activity: "Waiting for the prototype being built",
    doing: "start",
    steps: [],
    problem: null,
  });
  on.mark({ making: true });
  let queued = false;
  const begun = on.line.run(exploration, () =>
    // One that waited reads the board again: it may have changed meanwhile.
    build(on, [exploration, key], queued ? on.board() : board, change),
  );
  queued = begun === "inLine";
  return begun;
}

async function build(
  on: BuildOn,
  [exploration, key]: [string, string],
  board: Board,
  change: string | undefined,
): Promise<void> {
  on.mode.set(exploration, key, {
    activity: change ? "Starting the change" : "Starting",
    doing: "start",
    since: new Date().toISOString(),
  });
  on.told.started?.(exploration, key, change);
  await on.making(board).catch((error: unknown) => {
    on.mark({});
    makingFailed(on.mode, on.told, [exploration, key], error);
  });
}
