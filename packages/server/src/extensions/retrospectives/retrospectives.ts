// Retrospectives: after the builder finishes a card, a kobold looks back at
// what the agents did (traces.ts, look-back.ts) and names what went oddly.
// Each finding goes where it belongs: one in the app becomes a signal
// (through Signals' plug), so the team's own flow turns it into work; one
// in the factory goes to Kobble's feedback board as a bug, with the
// person's own GitHub sign-in. That board is public, so what is sent says
// only what went wrong in Kobble, in general words, never the lines from
// the trace (public-text.ts). A factory finding goes by itself unless the
// team switched that off (decision 0027); one that names something of the
// team's waits on the page for Send to Kobble, which sends it with that
// taken out. The same problem seen again is counted on its finding, never
// sent twice.
//
// What it found is kept on this computer, like the runs it reads, in the
// factory's personal settings folder (never in git).

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname } from "node:path";

import type { Claude } from "@software-factory/core";

import type { SignalsPlug } from "../../plugs/signals.ts";
import { Refused } from "../../refused.ts";
import { lookBack as askKobold, type Place, type Seen } from "./look-back.ts";
import type { TeamWords } from "../../feedback/team-words.ts";
import { publicPost } from "./public-text.ts";
import {
  type Run,
  runDigest,
  runKey,
  type Slept,
  sessionsOf,
} from "./traces.ts";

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
  status: Status;
  sent: Sent | null;
};

type Kept = {
  // The runs already looked back at, by key.
  looked: string[];
  findings: Finding[];
  // Whether factory findings go to Kobble's board by themselves, as the
  // team chose; null: never chosen, which is on (decision 0027). Cores up
  // to 0.15.6 kept a "sendToKobble" that was written false on every save,
  // so it never told a choice: it is read as never chosen.
  toKobble: "on" | "off" | null;
  lastLook: string | null;
  // Why the last look found nothing to say, when it could not look.
  problem: string | null;
};

export type RetrospectivesView = {
  looking: boolean;
  lastLook: string | null;
  problem: string | null;
  sendToKobble: boolean;
  // Runs finished and not looked back at yet.
  waiting: number;
  // Whether Signals is there to take the app's findings.
  signals: boolean;
  findings: Finding[];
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

// Runs looked back at in one go, newest first; older ones waiting when the
// retrospectives were switched on are passed over.
const AT_ONCE = 3;
const FIRST_ID = 1;

const EMPTY: Kept = {
  looked: [],
  findings: [],
  toKobble: null,
  lastLook: null,
  problem: null,
};

export class Retrospectives {
  private readonly options: Options;
  private looking: Promise<number> | null = null;

  constructor(options: Options) {
    this.options = options;
  }

  private now(): Date {
    return this.options.now?.() ?? new Date();
  }

  private read(): Kept {
    const { file } = this.options;
    if (!existsSync(file)) return EMPTY;
    try {
      const kept = JSON.parse(readFileSync(file, "utf8")) as Partial<Kept> & {
        sendToKobble?: unknown;
      };
      delete kept.sendToKobble;
      return { ...EMPTY, ...kept };
    } catch {
      return EMPTY;
    }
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

  view(): RetrospectivesView {
    const kept = this.read();
    return {
      looking: this.looking !== null,
      lastLook: kept.lastLook,
      problem: kept.problem,
      sendToKobble: kept.toKobble !== "off",
      waiting: this.waiting(kept).length,
      signals: this.options.signals() !== null,
      findings: [...kept.findings].sort((a, b) => b.last.localeCompare(a.last)),
    };
  }

  // Looks back at the runs finished since the last look (one look at a
  // time): the number of new findings.
  lookBack(): Promise<number> {
    if (this.looking) return this.looking;
    const look = this.look().finally(() => {
      this.looking = null;
      this.options.changed();
    });
    this.looking = look;
    this.options.changed();
    return look;
  }

  private async look(): Promise<number> {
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
    const at = this.now().toISOString();
    const kept = this.read();
    // Every run waiting is looked at now or passed over; a failed look
    // tries the same runs again next time.
    if (seen === null) {
      this.write({
        ...kept,
        lastLook: at,
        problem:
          "The kobold could not look back this time; it tries again with the next run.",
      });
      return 0;
    }
    const merged = this.merge(kept, seen, at);
    this.write({
      ...merged.kept,
      looked: [...kept.looked, ...waiting.map(runKey)],
      lastLook: at,
      problem: null,
    });
    for (const finding of merged.fresh) await this.sendByItself(finding);
    return merged.fresh.length;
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
  // counted again (and stays dismissed when it was); a new one gets an id.
  private merge(kept: Kept, seen: Seen[], at: string) {
    const findings = [...kept.findings];
    const fresh: Finding[] = [];
    let next = nextNumber(findings);
    for (const one of seen) {
      const there = findings.findIndex((finding) => finding.key === one.key);
      const old = there >= 0 ? findings[there] : undefined;
      if (old) {
        findings[there] = { ...old, last: at, times: old.times + 1 };
        continue;
      }
      const finding: Finding = {
        ...one,
        id: `R-${String(next++).padStart(4, "0")}`,
        at,
        last: at,
        times: 1,
        status: "new",
        sent: null,
      };
      findings.push(finding);
      fresh.push(finding);
    }
    return { kept: { ...kept, findings }, fresh };
  }

  // A new finding goes on by itself: the app's to Signals, the factory's to
  // Kobble unless the team switched that off, and only when it names
  // nothing of the team's. Failing quietly: it then waits on the page.
  private async sendByItself(finding: Finding): Promise<void> {
    if (finding.where === "unsure") return;
    if (finding.where === "app" && !this.options.signals()) return;
    if (finding.where === "factory" && this.read().toKobble === "off") return;
    await this.send(finding.id, finding.where, "itself").catch(() => undefined);
  }

  // Sends a finding where the team says: to Kobble, or as the app's signal.
  // By itself, a finding that names something of the team's is refused;
  // sent by the team, that is taken out.
  async send(
    id: string,
    to: Exclude<Place, "unsure">,
    by: "team" | "itself" = "team",
  ): Promise<Finding> {
    const finding = this.find(id);
    if (finding.status === "sent")
      throw new Refused("This finding was sent already.");
    const sent =
      to === "app" ? this.toSignals(finding) : await this.toKobble(finding, by);
    return this.change(id, { status: "sent", sent, where: to });
  }

  private toSignals(finding: Finding): Sent {
    const signals = this.options.signals();
    if (!signals)
      throw new Refused(
        "Signals is not installed, so the app's findings have nowhere to go.",
      );
    const [signal] = signals.report([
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
    ]);
    if (!signal) throw new Refused("Signals did not keep the finding.");
    return { to: "signals", ref: signal.id, url: null };
  }

  private async toKobble(
    finding: Finding,
    by: "team" | "itself",
  ): Promise<Sent> {
    const words = this.options.teamWords();
    const { title, body } = publicPost(
      finding,
      words,
      by,
      this.options.version,
    );
    const post = await this.options.kobble.send(title, body);
    return { to: "kobble", ref: `#${String(post.number)}`, url: post.url };
  }

  dismiss(id: string): Finding {
    this.find(id);
    return this.change(id, { status: "dismissed" });
  }

  // A dismissed finding back among those to look at.
  restore(id: string): Finding {
    const finding = this.find(id);
    if (finding.status !== "dismissed")
      throw new Refused("This finding is not dismissed.");
    return this.change(id, { status: "new" });
  }

  setSendToKobble(on: boolean): void {
    this.write({ ...this.read(), toKobble: on ? "on" : "off" });
  }

  private find(id: string): Finding {
    const finding = this.read().findings.find((one) => one.id === id);
    if (!finding) throw new Refused("There is no such finding.");
    return finding;
  }

  private change(id: string, change: Partial<Finding>): Finding {
    const kept = this.read();
    const findings = kept.findings.map((one) =>
      one.id === id ? { ...one, ...change } : one,
    );
    this.write({ ...kept, findings });
    return this.find(id);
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
