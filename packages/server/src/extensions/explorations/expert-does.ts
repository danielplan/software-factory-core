// The Expert doing a point, once the team pressed Do it: one turn of its own
// with the board's tools (expert-tools.ts) that makes the change itself, and
// asks Doodle for a change to the prototype its point is about. Its steps
// tick off on the point (`work`) as it goes; each thing it touched carries
// its label (expert-work.ts). When it is done, the chat gets one quiet line,
// and Doodle hears what changed, so it does not redo it. When the Expert
// needs input first, it asks under the point and the point stays open.

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  type Claude,
  type ExpertPoint,
  type ExpertWork,
  type KobbleStore,
  runsApp,
  runningName,
} from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";

import { COACH_HEADER } from "../../coach/setup-tools.ts";
import type { Talk } from "../../coach/talk.ts";
import { inLanguage } from "../../language.ts";
import { Refused } from "../../refused.ts";
import { explorationOf } from "./actions.ts";
import type { Act } from "./board-acts.ts";
import { boardText } from "./board-things.ts";
import { planReading } from "./card.ts";
import type { ChatNews } from "./chat-news.ts";
import type { ExpertTools } from "./expert-tools.ts";
import { changedNote, doneNote } from "./expert-words.ts";
import {
  changedThings,
  checkScope,
  labelled,
  madeOf,
  recorded,
  unlabelled,
} from "./expert-work.ts";

const TIME_LIMIT_MS = 10 * 60_000;

export type DoesOn = {
  claude: Claude;
  project: string;
  store: () => KobbleStore;
  talk: (id: string) => Talk;
  onChange: () => void;
  news: ChatNews;
  // An act on the board, as the Expert's; what it said.
  act: (id: string, act: Act) => string;
  // A change for Doodle to make to a prototype.
  change: (id: string, prototype: string, change: string) => void;
};

// A point being done: its token, whether the Expert's turn is over, and
// whether it did anything on the board.
type Doing = { token: string; over: boolean; acted: boolean };

export class ExpertDoes {
  private readonly on: DoesOn;
  private readonly doing = new Map<string, Doing>();
  private url = "";

  constructor(on: DoesOn) {
    this.on = on;
  }

  // Where the server answers the Expert's tools (exploration and point added).
  serveAt(url: string): void {
    this.url = url;
  }

  // The tools of a point being done; refused when it is not.
  tools(id: string, point: string): ExpertTools {
    const doing = this.doing.get(`${id}/${point}`);
    if (!doing) throw new Refused(`The Expert is not doing ${point} now.`);
    return {
      token: doing.token,
      act: (act) => this.act(id, point, act),
      look: () => this.look(id),
      change: (change) => this.changePrototype(id, point, change),
    };
  }

  // Doodle is done with a prototype (`made`), or could not make the change:
  // its steps on any point being done are over (the step says when Doodle
  // could not), and a point whose turn is over is finished. No `key`: Doodle's
  // turn is over and built nothing, so every step still waiting is over.
  prototypeDone(id: string, key: string | null, made: boolean): void {
    for (const [at, doing] of this.doing) {
      if (!at.startsWith(`${id}/`)) continue;
      const point = at.slice(id.length + 1);
      const found = this.find(id, point);
      if (
        !found?.point.work?.some((one) => one.act === "prototype" && !one.done)
      )
        continue;
      const store = this.on.store();
      const board = store.board(id);
      const mine = (one: ExpertWork) =>
        one.act === "prototype" &&
        !one.done &&
        board.things.some(
          (thing) =>
            thing.id === one.thing &&
            runsApp(thing) &&
            (key === null || thing.key === key),
        );
      const steps = found.point.work ?? [];
      this.update(id, point, (now) => ({
        ...now,
        work: (now.work ?? []).map((one) =>
          mine(one)
            ? { ...one, done: true, ...(made ? {} : { failed: true }) }
            : one,
        ),
      }));
      // No label on a change that was not made.
      if (!made)
        store.saveBoard(
          id,
          steps
            .filter(mine)
            .reduce(
              (now, one) => unlabelled(now, one.thing ?? "", point),
              board,
            ),
        );
      if (doing.over) this.finish(id, point);
    }
  }

  // The point, doing: one turn of the Expert's with the board's tools.
  async start(id: string, point: string): Promise<void> {
    const token = randomUUID();
    const doing: Doing = { token, over: false, acted: false };
    const found = this.find(id, point);
    if (!found) throw new Refused(`There is no point “${point}”.`);
    this.doing.set(`${id}/${point}`, doing);
    const result = await this.on.claude
      .run({
        agent: "explorer",
        cwd: this.on.project,
        prompt: this.prompt(id, found.point, found.text),
        readOnly: true,
        tools: ["Read", "Grep", "Glob"],
        deny: ["Read(**/.env*)"],
        instructions: inLanguage(
          readFileSync(join(guidesFolder, "expert-does.md"), "utf8"),
        ),
        mcp: {
          name: "board",
          url: `${this.url}/${id}/${point}`,
          headers: { [COACH_HEADER]: token },
        },
        session: { id: randomUUID(), resume: false },
        once: true,
        timeLimitMs: TIME_LIMIT_MS,
        onActivity: () => undefined,
      })
      .catch(() => ({ ok: false as const, text: "" }));
    doing.over = true;
    if (!doing.acted) {
      this.asks(id, point, result.ok ? result.text.trim() : "");
      return;
    }
    const work = this.find(id, point)?.point.work ?? [];
    if (work.every((one) => one.done)) this.finish(id, point);
  }

  // The Expert did nothing: it asked something first (or could not); the
  // point stays open under its words, to press Do it on again.
  private asks(id: string, point: string, words: string): void {
    this.doing.delete(`${id}/${point}`);
    const found = this.find(id, point);
    this.update(id, point, (now) => ({ ...now, state: "open" }));
    const quote = found?.text ?? "";
    this.on.talk(id).post({
      from: "expert",
      text: words || "I could not do that now. Try Do it again in a moment.",
      reply: { point, quote },
    });
    this.on.onChange();
  }

  // Done: the point says so, the chat gets one quiet line and Doodle hears
  // what changed.
  private finish(id: string, point: string): void {
    this.doing.delete(`${id}/${point}`);
    const found = this.find(id, point);
    if (!found) return;
    const work = found.point.work ?? [];
    // Nothing made (Doodle could not): back to open, its step saying so, to
    // try again; no line in the chat, and Doodle is not told it changed.
    if (madeOf(work).length === 0) {
      this.update(id, point, (now) => ({ ...now, state: "open" }));
      this.on.onChange();
      return;
    }
    this.update(id, point, (now) => ({ ...now, state: "done" }));
    this.on.talk(id).post({
      from: "expert",
      text: changedNote(work),
      changed: { point, things: changedThings(work) },
    });
    this.on.news.add(id, doneNote(found.text, work));
    this.on.onChange();
  }

  // One act of the Expert's, only on what its point is about; written on
  // the point, and the thing labelled.
  private act(id: string, point: string, act: Act): string {
    const store = this.on.store();
    const found = this.find(id, point);
    if (!found) throw new Refused(`There is no point “${point}”.`);
    const before = store.board(id);
    checkScope(before, found.point, act);
    const said = this.on.act(id, act);
    const done = recorded(found.point, act, before, store.board(id));
    store.saveBoard(id, done.board);
    this.update(id, point, (now) => ({ ...now, work: done.work }));
    this.markActed(id, point);
    this.on.onChange();
    return said;
  }

  // A change to the prototype its point is about, for Doodle; the step
  // stays open until Doodle is done.
  private changePrototype(id: string, point: string, change: string): string {
    const found = this.find(id, point);
    const board = this.on.store().board(id);
    const prototype = board.things.find(
      (one) =>
        runsApp(one) &&
        (one.id === found?.point.on || one.key === found?.point.prototype),
    );
    if (!found || !prototype || !runsApp(prototype))
      throw new Refused("Your point is not about a prototype.");
    this.on.change(
      id,
      prototype.key,
      `${change} (The Expert's point: ${found.text})`,
    );
    this.markActed(id, point);
    this.update(id, point, (now) => ({
      ...now,
      work: [
        // A try before that Doodle could not make is over, this is the next.
        ...(now.work ?? []).filter(
          (one) => !(one.failed && one.thing === prototype.id),
        ),
        {
          act: "prototype",
          kind: "prototype",
          name: runningName(prototype),
          thing: prototype.id,
          done: false,
        },
      ],
    }));
    this.on
      .store()
      .saveBoard(id, labelled(board, prototype.id, found.point, "changed"));
    this.on.onChange();
    return `Asked Doodle to change prototype ${prototype.key}; it shows on the board as Doodle builds it.`;
  }

  private markActed(id: string, point: string): void {
    const doing = this.doing.get(`${id}/${point}`);
    if (doing) doing.acted = true;
  }

  private look(id: string): string {
    const store = this.on.store();
    return boardText(explorationOf(store, id), store.board(id));
  }

  private prompt(id: string, point: ExpertPoint, text: string): string {
    const store = this.on.store();
    const exploration = explorationOf(store, id);
    const board = store.board(id);
    const on = board.things.find((one) => one.id === point.on);
    return [
      `Exploration ${id}, "${exploration.title}". The team pressed Do it on your point.`,
      "",
      `The problem: ${text}`,
      `What you would change: ${point.change ?? point.todo}`,
      `Why: ${point.why}`,
      on
        ? `It is about ${on.id} (${on.kind}) on the board.`
        : "It is not about one thing on the board.",
      ...(point.prototype ? [`It is about prototype ${point.prototype}.`] : []),
      "",
      "## The board",
      boardText(exploration, board),
      "",
      "## The plan card (to read; Doodle keeps it)",
      planReading(store, id),
    ].join("\n");
  }

  private find(
    id: string,
    point: string,
  ): { text: string; point: ExpertPoint } | null {
    const talk = this.on.talk(id);
    const message = [...talk.messages, ...talk.after].findLast(
      (one) => one.point?.id === point,
    );
    return message?.point ? { text: message.text, point: message.point } : null;
  }

  private update(
    id: string,
    point: string,
    change: (now: ExpertPoint) => ExpertPoint,
  ): void {
    this.on.talk(id).rewrite(
      (message) => message.point?.id === point,
      (message) =>
        message.point ? { ...message, point: change(message.point) } : message,
    );
  }
}
