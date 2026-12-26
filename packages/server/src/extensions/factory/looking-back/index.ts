// Looking back, as the Factory serves it: every few minutes it looks back at
// the runs the builder finished (looking-back.ts).

import { execFile } from "node:child_process";
import { join } from "node:path";

import { CORE_VERSION } from "@software-factory/core";

import { FeedbackBoard } from "../../../feedback/board.ts";
import { teamWordsOf } from "../../../feedback/team-words.ts";
import type { Host } from "../../../plugs/extension.ts";
import { LookingBack } from "./looking-back.ts";
import { lookingBackRoutes } from "./routes.ts";
import {
  claudeHome,
  copiesOf,
  readRuns,
  sessionFolders,
  sleptIn,
  type Slept,
} from "./traces.ts";

const EVERY_MS = 10 * 60_000;

export function lookingBackOf(host: Host) {
  const copies = copiesOf(host.project);
  const board = new FeedbackBoard(
    host.kobbleHome(),
    join(host.factory, "settings", "feedback-sent.json"),
  );
  const lookingBack = new LookingBack({
    // The file Retrospectives kept: what was found before is still there.
    file: join(host.factory, "settings", "retrospectives.json"),
    teamFile: join(host.factory, "looking-back.json"),
    runs: () => readRuns(copies),
    folders: () => sessionFolders(copies, claudeHome()),
    slept: macSleep,
    claude: host.claude,
    cwd: host.project,
    signals: () => host.plug("signals"),
    kobble: { send: (title, body) => board.send("bug", title, body) },
    teamWords: () => teamWordsOf(host.project, host.factory),
    version: CORE_VERSION,
    changed: () => {
      host.changed("looking-back");
    },
  });
  let timer: ReturnType<typeof setInterval> | null = null;
  return {
    routes: lookingBackRoutes(lookingBack),
    sends: () => lookingBack.sends(),
    start: () => {
      // What waits goes on at once; the runs are looked at later.
      setTimeout(() => void lookingBack.settle(), 0).unref();
      timer = setInterval(() => {
        void lookingBack.lookBack().catch(() => undefined);
      }, EVERY_MS);
      timer.unref();
    },
    stop: () => {
      if (timer) clearInterval(timer);
      timer = null;
    },
  };
}

// When a Mac slept, from its power log; nothing on another computer.
function macSleep(from: string, to: string): Promise<Slept[]> {
  if (process.platform !== "darwin") return Promise.resolve([]);
  return new Promise((resolve) => {
    execFile(
      "/usr/bin/pmset",
      ["-g", "log"],
      { maxBuffer: 64 * 1024 * 1024, timeout: 20_000 },
      (error, out) => {
        resolve(error ? [] : sleptIn(out, from, to));
      },
    );
  });
}
