// The memory while the factory runs: looked at often, so what was learned
// goes out about a minute after the last change, and Claude Code's private
// notes looked through once.

import { join } from "node:path";

import { FACTORY_FOLDER } from "@software-factory/core";

import { cardsFor, type TaskBoards } from "../cards/cards-for.ts";
import { type CodeHost, codeHostFor, type CodeHosts } from "../code-host.ts";
import type { PlugBoard } from "../plugs/index.ts";
import type { Session } from "../session.ts";
import { lookThroughNotes } from "./private-notes.ts";
import { namesIn } from "./screen.ts";
import { MemorySync } from "./sync.ts";
import { publicAnswer } from "./visibility.ts";

const EVERY_MS = 15_000;

type Slots = { tasks: TaskBoards; code: CodeHosts };

// The project's own code host; none before there is a board or one.
function codeHostOfProject(session: Session, slots: Slots): CodeHost | null {
  const factory = join(session.options.project, FACTORY_FOLDER);
  const board = cardsFor(factory, slots.tasks);
  if ("problem" in board) return null;
  const host = codeHostFor(
    factory,
    session.options.available.extensions,
    slots.code,
    board.repository,
  );
  return "problem" in host ? null : host;
}

export function memoryOf(session: Session, slots: Slots, plug: PlugBoard) {
  const { project } = session.options;
  const sync = new MemorySync({
    project,
    names: () => namesIn(plug("signals"), plug("personas")),
    isPublic: publicAnswer(() => codeHostOfProject(session, slots)),
  });
  let timer: NodeJS.Timeout | undefined;
  // What cannot be done now (no internet, git busy) is done next time.
  const look = () => {
    void sync.tick().catch(() => undefined);
  };
  return {
    start: () => {
      look();
      timer = setInterval(look, EVERY_MS);
      timer.unref();
      void lookThroughNotes(session.options.coach.claude, project).catch(
        () => undefined,
      );
    },
    stop: () => {
      clearInterval(timer);
    },
  };
}
