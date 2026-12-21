// Retrospectives: after the builder finishes a card, a kobold looks back at
// what its agents did and names what went oddly; the app's problems become
// signals, the factory's go to Kobble (retrospectives.ts). An add-on: the
// team installs it in the Marketplace. It looks every few minutes for runs
// the builder finished, and when the team asks.

import { execFile } from "node:child_process";
import { join } from "node:path";

import { CORE_VERSION, defineExtension } from "@software-factory/core";

import { FeedbackBoard } from "../../feedback/board.ts";
import type { Host, Served } from "../../plugs/extension.ts";
import { teamWordsOf } from "../../feedback/team-words.ts";
import { Retrospectives } from "./retrospectives.ts";
import { retrospectivesRoutes } from "./routes.ts";
import {
  claudeHome,
  copiesOf,
  readRuns,
  sessionFolders,
  sleptIn,
  type Slept,
} from "./traces.ts";

export const extension = defineExtension({
  id: "retrospectives",
  name: "Retrospectives",
  about: "Looks back at how each card was built and reports what went oddly.",
  needs: ["factory"],
  brings: { pages: ["retrospectives"] },
});

const EVERY_MS = 10 * 60_000;

export function serve(host: Host): Served {
  const copies = copiesOf(host.project);
  const board = new FeedbackBoard(
    host.kobbleHome(),
    join(host.factory, "settings", "feedback-sent.json"),
  );
  const retrospectives = new Retrospectives({
    file: join(host.factory, "settings", "retrospectives.json"),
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
      host.changed("retrospectives");
    },
  });
  let timer: ReturnType<typeof setInterval> | null = null;
  return {
    routes: retrospectivesRoutes(retrospectives),
    offers: {
      kobbleSending: {
        byItself: () => retrospectives.view().sendToKobble,
      },
    },
    start: () => {
      timer = setInterval(() => {
        void retrospectives.lookBack().catch(() => undefined);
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
