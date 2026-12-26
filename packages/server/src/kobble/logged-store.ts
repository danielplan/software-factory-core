// Kobble's records, with every change to an exploration written to the usage
// log as well (usage-log.ts), when the company switched it on. Every way of
// saving something of an exploration is here, so nothing is saved past the
// log (usage-saves.test.ts). A version of the running app also keeps its
// change, as a patch from its branch, and what a person added is copied to
// the log's folder. Nothing the log does stops or slows a save.

import {
  type Board,
  type Conversation,
  type KobbleKind,
  type KobbleKinds,
  KobbleStore,
  type PlanCard,
  run,
  type Said,
  type Thing,
} from "@software-factory/core";

import { boardEvents, newVersions, patchPath } from "./usage-board.ts";
import {
  explorationEvents,
  type UsageEvent,
  type UsageLog,
} from "./usage-log.ts";
import { noteOwnFiles } from "./usage-own.ts";
import { type Heard, heardIn, talkEvents } from "./usage-talk.ts";

type By = Thing["by"];
type NewVersion = ReturnType<typeof newVersions>[number];

// Also to the usage log, when it is on, for what no save shows (a tap, the
// Expert looking) and records kept beside the store.
export function logged(
  store: KobbleStore,
  exploration: string | null,
  events: () => UsageEvent[],
): void {
  if (!(store instanceof LoggedStore)) return;
  quietly(() => {
    store.usage.write(exploration, events());
  });
}

// A board saved, with who did it, for the log.
export function saveBoardBy(
  store: KobbleStore,
  id: string,
  board: Board,
  by: By,
): Board {
  return store instanceof LoggedStore
    ? store.saveBoard(id, board, by)
    : store.saveBoard(id, board);
}

// The plan saved, with who wrote it, for the log.
export function savePlanBy(
  store: KobbleStore,
  id: string,
  text: string,
  by: string,
): void {
  if (store instanceof LoggedStore) store.savePlan(id, text, by);
  else store.savePlan(id, text);
}

// What is said so far while a turn still runs: logged now, saved later.
export function saidSoFar(
  store: KobbleStore,
  id: string,
  messages: Said[],
): void {
  if (store instanceof LoggedStore) store.noteSaid(id, messages);
}

function quietly(work: () => void): void {
  try {
    work();
  } catch {
    // The log must never stop anyone's work.
  }
}

// What the log has of each talk, while this server runs.
const talks = new Map<string, Heard>();

export class LoggedStore extends KobbleStore {
  // Also for records kept beside the store (the Expert's decisions).
  readonly usage: UsageLog;
  private readonly project: string;
  private readonly factoryFolder: string;
  // The patches still being written.
  private readonly patches = new Set<Promise<void>>();

  constructor(factory: string, project: string, usage: UsageLog) {
    super(factory);
    this.factoryFolder = factory;
    this.project = project;
    this.usage = usage;
  }

  override put<K extends KobbleKind>(
    kind: K,
    record: KobbleKinds[K],
  ): KobbleKinds[K] {
    // Only an exploration's changes are logged: read as it was before.
    if (kind !== "explorations") return super.put(kind, record);
    const before = this.before(
      () => this.get(kind, record.id) as KobbleKinds["explorations"] | null,
    );
    const saved = super.put(kind, record);
    quietly(() => {
      this.usage.write(
        record.id,
        explorationEvents(before ?? null, saved as KobbleKinds["explorations"]),
      );
    });
    return saved;
  }

  override saveBoard(id: string, board: Board, by?: By): Board {
    const before = this.before(() => this.board(id));
    const saved = super.saveBoard(id, board);
    quietly(() => {
      noteOwnFiles(this.factoryFolder, this.usage, id);
      if (!before) return;
      this.usage.write(id, boardEvents(before, saved, by));
      for (const one of newVersions(before, saved)) this.patchOf(id, one);
    });
    return saved;
  }

  override saveConversation(id: string, talk: Conversation): void {
    const heard = this.before(() => this.heard(id));
    super.saveConversation(id, talk);
    quietly(() => {
      noteOwnFiles(this.factoryFolder, this.usage, id);
      if (heard) this.usage.write(id, talkEvents(heard, talk.messages, true));
    });
  }

  noteSaid(id: string, messages: Said[]): void {
    quietly(() => {
      noteOwnFiles(this.factoryFolder, this.usage, id);
      this.usage.write(id, talkEvents(this.heard(id), messages));
    });
  }

  override saveCard(id: string, card: PlanCard): PlanCard {
    const before = this.before(() => this.card(id));
    const saved = super.saveCard(id, card);
    quietly(() => {
      const estimated = (one: PlanCard | null | undefined) =>
        JSON.stringify([one?.estimate ?? null, one?.parts ?? null]);
      if (estimated(before) !== estimated(saved))
        this.usage.write(id, [
          {
            event: "plan-estimate",
            estimate: saved.estimate ?? null,
            parts: saved.parts ?? null,
          },
        ]);
    });
    return saved;
  }

  override savePlan(id: string, text: string, by?: string): void {
    const before = this.before(() => this.plan(id));
    super.savePlan(id, text);
    if (before !== text)
      quietly(() => {
        this.usage.write(id, [{ event: "plan", text, ...(by ? { by } : {}) }]);
      });
  }

  override saveHandoff(id: string, text: string): void {
    super.saveHandoff(id, text);
    quietly(() => {
      this.usage.write(id, [{ event: "handoff-text", text }]);
    });
  }

  override saveOwn(
    ...[id, folder, name, bytes]: Parameters<KobbleStore["saveOwn"]>
  ): string {
    const saved = super.saveOwn(id, folder, name, bytes);
    quietly(() => {
      const file = `files/${id}/${folder}/${saved}`;
      this.usage.keep(file, bytes);
      this.usage.write(id, [{ event: "file-kept", file }]);
    });
    return saved;
  }

  // Every patch asked for is written.
  async settled(): Promise<void> {
    await Promise.all(this.patches);
  }

  // As it was before a save; none when it cannot be read.
  private before<T>(read: () => T): T | undefined {
    try {
      return read();
    } catch {
      return undefined;
    }
  }

  private heard(id: string): Heard {
    const key = `${this.usage.folder}\n${this.root}\n${id}`;
    const known = talks.get(key);
    if (known) return known;
    const heard = heardIn(this.conversation(id).messages);
    talks.set(key, heard);
    return heard;
  }

  private patchOf(id: string, one: NewVersion): void {
    const patch = this.keepPatch(id, one).finally(() => {
      this.patches.delete(patch);
    });
    this.patches.add(patch);
  }

  // The version's change: from the one before it, or for the first from
  // where its branch left the project's.
  private async keepPatch(id: string, one: NewVersion): Promise<void> {
    try {
      const git = (...args: string[]) =>
        run("git", ["-C", this.project, ...args]);
      const { commit } = one.version;
      const base =
        one.before ?? (await git("merge-base", "HEAD", commit)).trim();
      this.usage.keep(patchPath(id, one), await git("diff", base, commit));
    } catch {
      // The log must never stop anyone's work.
    }
  }
}
