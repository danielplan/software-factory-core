// Kobble's records, with every change to an exploration written to the usage
// log as well (usage-log.ts), when the company switched it on. A prototype
// the kobold made also keeps its change, as a patch from its branch.

import {
  type Board,
  type Conversation,
  type KobbleKind,
  type KobbleKinds,
  KobbleStore,
  run,
} from "@software-factory/core";

import {
  boardEvents,
  conversationEvents,
  explorationEvents,
  type UsageEvent,
  type UsageLog,
} from "./usage-log.ts";

// Also to the usage log, when it is on, for records kept beside the store
// (the Expert's decisions, Doodle's push-backs); it never stops anyone's
// work.
export function logged(
  store: KobbleStore,
  exploration: string | null,
  events: () => UsageEvent[],
): void {
  if (!(store instanceof LoggedStore)) return;
  try {
    store.usage.write(exploration, events());
  } catch {
    // The log must never stop anyone's work.
  }
}

export class LoggedStore extends KobbleStore {
  // Also for records kept beside the store (the Expert's decisions).
  readonly usage: UsageLog;
  private readonly project: string;

  constructor(factory: string, project: string, usage: UsageLog) {
    super(factory);
    this.project = project;
    this.usage = usage;
  }

  override put<K extends KobbleKind>(
    kind: K,
    record: KobbleKinds[K],
  ): KobbleKinds[K] {
    // Only an exploration's changes are logged: read as it was before.
    const logged = kind === "explorations";
    const before = logged
      ? (this.get(kind, record.id) as KobbleKinds["explorations"] | null)
      : null;
    const saved = super.put(kind, record);
    if (logged)
      this.usage.write(
        record.id,
        explorationEvents(before, saved as KobbleKinds["explorations"]),
      );
    return saved;
  }

  override saveBoard(id: string, board: Board): Board {
    const before = this.board(id);
    const saved = super.saveBoard(id, board);
    const events = boardEvents(before, saved);
    this.usage.write(id, events);
    for (const made of events.filter((e) => e.event === "prototype-made"))
      void this.keepPatch(id, String(made.key), String(made.branch));
    return saved;
  }

  override saveConversation(id: string, talk: Conversation): void {
    const before = this.conversation(id);
    super.saveConversation(id, talk);
    this.usage.write(id, conversationEvents(before, talk));
  }

  // The prototype's change, as the commit on its branch shows it.
  private async keepPatch(id: string, key: string, branch: string) {
    try {
      const patch = await run("git", ["-C", this.project, "show", branch]);
      const at = new Date().toISOString().replace(/[:.]/g, "-");
      this.usage.keep(id, `${key}-${at}.patch`, patch);
    } catch {
      // The log must never stop anyone's work.
    }
  }
}
