// Where each maker's own tool is served (maker-tools.ts): one token per
// prototype being made, and the MCP its Claude Code is given.

import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { Claude, RunOptions } from "@software-factory/core";

export type MakerSession = { id: string; resume: boolean };
import { skillsFolder } from "@software-factory/skills";

import { COACH_HEADER } from "../../coach/setup-tools.ts";
import { Refused } from "../../refused.ts";
import type { MakerTools } from "./maker-tools.ts";
import { goBackIn } from "./history.ts";
import { catchUpIn } from "./main-catch-up.ts";

const keyOf = (exploration: string, key: string) => `${exploration}/${key}`;

export class MakerDesk {
  private url = "";
  private readonly tokens = new Map<string, string>();
  // Changes asked while Tinker was on the prototype, oldest first: next in
  // line, made in the run after.
  private readonly asked = new Map<string, string[]>();

  // The conversation of each prototype's maker, while it makes it, and the
  // one kept from its last maker.
  private readonly sessions = new Map<string, string>();
  private readonly kept = new Map<string, string>();

  // The maker's conversation for the prototype: the one its makers had
  // before (continued, so it knows what was made and asked), also the one
  // saved with its copy before the server started again, or a new one.
  sessionFor(
    exploration: string,
    key: string,
    saved: string | null = null,
  ): MakerSession {
    const at = keyOf(exploration, key);
    const before = this.kept.get(at) ?? saved;
    const session = before
      ? { id: before, resume: true }
      : { id: randomUUID(), resume: false };
    this.sessions.set(at, session.id);
    return session;
  }

  // The maker went on in a new conversation (the old one could not be
  // continued): changes are told to it, and it is the one kept.
  use(exploration: string, key: string, session: string): void {
    this.sessions.set(keyOf(exploration, key), session);
  }

  // The maker is done, or stopped: its conversation is kept for the next
  // change; the conversation, to save with the copy.
  done(exploration: string, key: string): string | null {
    const at = keyOf(exploration, key);
    const session = this.sessions.get(at) ?? null;
    if (session) this.kept.set(at, session);
    this.sessions.delete(at);
    return session;
  }

  wait(exploration: string, key: string, request: string): void {
    const at = keyOf(exploration, key);
    this.asked.set(at, [...(this.asked.get(at) ?? []), request.trim()]);
  }

  // Whether a change waits for any prototype of the exploration.
  anyWaiting(exploration: string): boolean {
    const at = keyOf(exploration, "");
    return [...this.asked.keys()].some((one) => one.startsWith(at));
  }

  // The changes that waited, as one request (taken), or none. Going back
  // to an earlier version, or the newest main brought in, is a request on
  // its own: the changes asked
  // before it are taken first, then it, and what came after waits on.
  waiting(exploration: string, key: string): string | null {
    const at = keyOf(exploration, key);
    const all = this.asked.get(at) ?? [];
    const back = all.findIndex(
      (one) => goBackIn(one) !== null || catchUpIn(one),
    );
    const until = back === 0 ? 1 : back;
    const asked = back === -1 ? all : all.slice(0, until);
    const rest = back === -1 ? [] : all.slice(until);
    if (rest.length > 0) this.asked.set(at, rest);
    else this.asked.delete(at);
    if (asked.length === 0) return null;
    return asked.length === 1
      ? (asked[0] ?? null)
      : asked.map((one, n) => `${String(n + 1)}. ${one}`).join("\n");
  }

  // Where the server answers the makers' tools (exploration and key added).
  serveAt(url: string): void {
    this.url = url;
  }

  // The tool a new maker of the prototype is given; none until served.
  mcpFor(exploration: string, key: string): RunOptions["mcp"] {
    if (!this.url) return undefined;
    const token = randomUUID();
    this.tokens.set(keyOf(exploration, key), token);
    return {
      name: "prototype",
      url: `${this.url}/${exploration}/${key}`,
      headers: { [COACH_HEADER]: token },
    };
  }

  tools(
    exploration: string,
    key: string,
    look: MakerTools["look"],
  ): MakerTools {
    const token = this.tokens.get(keyOf(exploration, key));
    if (!token) throw new Refused(`Nobody makes ${exploration} ${key} now.`);
    return { token, look };
  }
}

const TIME_LIMIT_MS = 60 * 60_000;

// How a maker is asked, in one conversation: to make the prototype (or
// change it, continuing its makers' conversation), in the prototype's copy,
// with the explore skill and its own tool, every step told. A conversation
// that cannot be continued starts anew.
export function askerFor(on: {
  claude: Claude;
  folder: string;
  model: string;
  // How long it thinks before it builds (Settings, making prototypes).
  effort?: NonNullable<RunOptions["effort"]>;
  session: MakerSession;
  mcp: RunOptions["mcp"];
  onStep: (line: string) => void;
  onFresh?: (session: string) => void;
  // What Tinker is told to do: the explore skill, unless another guide.
  instructions?: string;
}) {
  let session = on.session;
  const run = (prompt: string, resume: boolean) =>
    on.claude.run({
      model: on.model,
      ...(on.effort ? { effort: on.effort } : {}),
      cwd: on.folder,
      prompt,
      readOnly: false,
      deny: ["Read(**/.env*)"],
      instructions:
        on.instructions ??
        readFileSync(join(skillsFolder, "explore", "SKILL.md"), "utf8"),
      session: { id: session.id, resume },
      ...(on.mcp ? { mcp: on.mcp } : {}),
      timeLimitMs: TIME_LIMIT_MS,
      onActivity: on.onStep,
    });
  // The prompt, or what it is once it is known whether the conversation
  // goes on (a continued one needs less of it).
  return async (
    prompt: string | ((continued: boolean) => string),
    resume: boolean,
  ) => {
    const words = (continued: boolean) =>
      typeof prompt === "string" ? prompt : prompt(continued);
    const continued = resume || session.resume;
    const answer = await run(words(continued), continued);
    if (answer.ok || resume || !session.resume) return answer;
    session = { id: randomUUID(), resume: false };
    on.onFresh?.(session.id);
    return await run(words(false), false);
  };
}
