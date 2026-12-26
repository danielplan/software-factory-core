// Looking back: after the builder finishes a card, a kobold looks back at
// what the agents did (traces.ts, look-back.ts) and names what went oddly.
// Every finding goes on by itself, in every factory: one that is Kobble's
// goes to its makers' feedback board when the team switched that on (that
// board is public, so it says only what went wrong in Kobble, never the
// lines from the trace: public-text.ts); everything else, and one of
// Kobble's that names something of the team's or with the switch off,
// becomes a signal for Sieve to sort. The same problem seen again is counted
// on its finding, never sent twice.
//
// What it found is kept on this computer, like the runs it reads, in the
// factory's personal settings folder (never in git). The switch is this
// computer's choice; without one, the team's (factory/looking-back.json,
// written by the upgrade for a team that had Retrospectives), else off.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname } from "node:path";

import type { Claude } from "@software-factory/core";

import type { SignalsPlug } from "../../../plugs/signals.ts";
import { lookBack as askKobold, type Seen } from "./look-back.ts";
import type { TeamWords } from "../../../feedback/team-words.ts";
import { publicPost } from "./public-text.ts";
import {
  type Run,
  runDigest,
  runKey,
  type Slept,
  sessionsOf,
} from "./traces.ts";

// "dismissed": put away on the Retrospectives page, which is gone.
export type Status = "new" | "sent" | "dismissed";

export type Sent = {
  to: "kobble" | "signals";
  ref: string;
  url: string | null;
};

export type Finding = Seen & {
  id: string;
  // When it was first and last seen, and how many runs showed it.
  at: string;
  last: string;
  times: number;
  // The other cards whose runs showed it.
  alsoOn?: number[];
  status: Status;
  sent: Sent | null;
};

type Kept = {
  // The runs already looked back at, by key.
  looked: string[];
  findings: Finding[];
  // Whether Kobble's own findings go to its board, as chosen on this
  // computer; null: never chosen. Cores up to 0.15.6 kept a "sendToKobble"
  // that was written false on every save, so it never told a choice.
  toKobble: "on" | "off" | null;
};

// What a card shows of what was found while it was built.
export type CardFinding = {
  id: string;
  title: string;
  what: string;
  sent: Sent | null;
};

export type LookingBackView = {
  sendToKobble: boolean;
  // What was found while this card was built.
  findings: CardFinding[];
};

// Kobble's feedback board, as the retrospectives use it.
export type KobbleBoard = {
  send: (
    title: string,
    body: string,
  ) => Promise<{ number: number; url: string }>;
};

export type Options = {
  // The factory's file for what was found.
  file: string;
  // The team's choice for the switch, for a computer that made none.
  teamFile: string;
  // The builder's finished runs, and the session folders of its copies.
  runs: () => Run[];
  folders: () => string[];
  // When the computer slept between two times; none where that is not known.
  slept: (from: string, to: string) => Promise<Slept[]>;
  claude: Claude;
  cwd: string;
  signals: () => SignalsPlug | null;
  kobble: KobbleBoard;
  // The team's own words, which never go on Kobble's public board.
  teamWords: () => TeamWords;
  version: string;
  changed: () => void;
  now?: () => Date;
  readFile?: (file: string) => string;
};

// Runs looked back at in one go, newest first; older ones waiting on the
// first look are passed over.
const AT_ONCE = 3;
const FIRST_ID = 1;

const EMPTY: Kept = { looked: [], findings: [], toKobble: null };

export class LookingBack {
  private readonly options: Options;
  private looking: Promise<number> | null = null;
  private settling: Promise<void> = Promise.resolve();

  constructor(options: Options) {
    this.options = options;
  }

  private now(): Date {
    return this.options.now?.() ?? new Date();
  }

  private read(): Kept {
    const kept = readJson(this.options.file) as Partial<Kept> | null;
    return {
      looked: kept?.looked ?? [],
      findings: kept?.findings ?? [],
      toKobble: kept?.toKobble ?? EMPTY.toKobble,
    };
  }

  private write(kept: Kept): void {
    mkdirSync(dirname(this.options.file), { recursive: true });
    writeFileSync(this.options.file, `${JSON.stringify(kept, null, 2)}\n`);
    this.options.changed();
  }

  // The finished runs not looked back at yet, newest first.
  private waiting(kept: Kept): Run[] {
    return this.options
      .runs()
      .filter((run) => run.ended !== null && !kept.looked.includes(runKey(run)))
      .sort((a, b) => Date.parse(b.started) - Date.parse(a.started));
  }

  // Whether what is Kobble's own goes to its makers.
  sends(): boolean {
    const { toKobble } = this.read();
    if (toKobble) return toKobble === "on";
    const team = readJson(this.options.teamFile) as {
      sendToKobble?: unknown;
    } | null;
    return team?.sendToKobble === true;
  }

  setSends(on: boolean): void {
    this.write({ ...this.read(), toKobble: on ? "on" : "off" });
  }

  view(card: number | null): LookingBackView {
    const findings = this.read().findings.filter(
      (one) =>
        card !== null &&
        one.status !== "dismissed" &&
        (one.card === card || one.alsoOn?.includes(card)),
    );
    return {
      sendToKobble: this.sends(),
      findings: findings.map(({ id, title, what, sent }) => ({
        id,
        title,
        what,
        sent,
      })),
    };
  }

  // Looks back at the runs finished since the last look (one look at a
  // time): the number of new findings. What still waits goes on first.
  lookBack(): Promise<number> {
    if (this.looking) return this.looking;
    const look = this.look().finally(() => {
      this.looking = null;
    });
    this.looking = look;
    return look;
  }

  private async look(): Promise<number> {
    await this.settle();
    const before = this.read();
    const waiting = this.waiting(before);
    if (waiting.length === 0) return 0;
    const runs = waiting.slice(0, AT_ONCE);
    const digests = await Promise.all(runs.map((run) => this.digestOf(run)));
    const seen = await askKobold(
      this.options.claude,
      this.options.cwd,
      digests,
    );
    // A look that failed tries the same runs again next time.
    if (seen === null) return 0;
    const at = this.now().toISOString();
    const kept = this.read();
    const merged = this.merge(kept, seen, at);
    // Every run waiting is looked at now or passed over.
    this.write({
      ...merged.kept,
      looked: [...kept.looked, ...waiting.map(runKey)],
    });
    await this.settle();
    return merged.fresh;
  }

  private async digestOf(run: Run): Promise<string> {
    const read =
      this.options.readFile ?? ((file: string) => readFileSync(file, "utf8"));
    const files = sessionsOf(run, this.options.folders(), this.now().getTime());
    const sessions = files.map((file) => ({
      name: basename(file, ".jsonl").slice(0, 8),
      text: read(file),
    }));
    const slept = await this.options
      .slept(run.started, run.ended ?? this.now().toISOString())
      .catch(() => []);
    return runDigest(run, sessions, slept);
  }

  // The findings seen, added to those kept: a problem already kept is
  // counted again; a new one gets an id.
  private merge(kept: Kept, seen: Seen[], at: string) {
    const findings = [...kept.findings];
    let fresh = 0;
    let next = nextNumber(findings);
    for (const one of seen) {
      const there = findings.findIndex((finding) => finding.key === one.key);
      const old = there >= 0 ? findings[there] : undefined;
      if (old) {
        findings[there] = {
          ...old,
          last: at,
          times: old.times + 1,
          alsoOn: alsoOn(old, one.card),
        };
        continue;
      }
      findings.push({
        ...one,
        id: `R-${String(next++).padStart(4, "0")}`,
        at,
        last: at,
        times: 1,
        status: "new",
        sent: null,
      });
      fresh++;
    }
    return { kept: { ...kept, findings }, fresh };
  }

  // Sends on every finding that still waits, also one an earlier Kobble left
  // on the Retrospectives page: each once, one pass at a time.
  settle(): Promise<void> {
    this.settling = this.settling.then(async () => {
      for (const finding of this.read().findings)
        if (finding.status === "new") await this.sendOn(finding);
    });
    return this.settling;
  }

  // One finding goes where it belongs. When neither way is open (the board
  // does not answer, Signals is not installed), it waits for the next pass.
  private async sendOn(finding: Finding): Promise<void> {
    try {
      const post =
        finding.where === "factory" && this.sends() ? this.post(finding) : null;
      const sent = post ? await this.toKobble(post) : this.toSignals(finding);
      if (sent) this.change(finding.id, { status: "sent", sent });
    } catch {
      // It stays waiting.
    }
  }

  // The post for Kobble's board; none when the finding names something of
  // the team's, which is never sent by itself.
  private post(finding: Finding): { title: string; body: string } | null {
    const words = this.options.teamWords();
    return publicPost(finding, words, this.options.version);
  }

  private async toKobble(post: { title: string; body: string }): Promise<Sent> {
    const sent = await this.options.kobble.send(post.title, post.body);
    return { to: "kobble", ref: `#${String(sent.number)}`, url: sent.url };
  }

  private toSignals(finding: Finding): Sent | null {
    const [signal] =
      this.options.signals()?.report([
        {
          type: "bug",
          source: "errors",
          sourceId: `retrospective:${finding.key}`,
          customer: null,
          persona: null,
          at: this.now().toISOString(),
          text: [
            finding.title,
            finding.what,
            finding.evidence && `From the trace:\n${finding.evidence}`,
          ]
            .filter(Boolean)
            .join("\n\n"),
          status: "new",
          to: null,
        },
      ]) ?? [];
    return signal ? { to: "signals", ref: signal.id, url: null } : null;
  }

  private change(id: string, change: Partial<Finding>): void {
    const kept = this.read();
    const findings = kept.findings.map((one) =>
      one.id === id ? { ...one, ...change } : one,
    );
    this.write({ ...kept, findings });
  }
}

function alsoOn(finding: Finding, card: number | null): number[] {
  const also = finding.alsoOn ?? [];
  return card === null || card === finding.card || also.includes(card)
    ? also
    : [...also, card];
}

// A file of the factory's, or null when it is not there or does not read.
function readJson(file: string): unknown {
  if (!existsSync(file)) return null;
  try {
    return JSON.parse(readFileSync(file, "utf8")) as unknown;
  } catch {
    return null;
  }
}

function nextNumber(findings: Finding[]): number {
  return (
    findings.reduce(
      (most, one) => Math.max(most, Number(one.id.slice(2)) || 0),
      FIRST_ID - 1,
    ) + 1
  );
}
