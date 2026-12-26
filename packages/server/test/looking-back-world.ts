// Looking back with a stand-in kobold, Signals and Kobble's board, and the
// made-up runs and findings its tests look at.

import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after } from "node:test";

import type { Claude, KobbleSignal, RunOptions } from "@software-factory/core";

import type { NewSignal, SignalsPlug } from "../src/plugs/signals.ts";
import type { TeamWords } from "../src/feedback/team-words.ts";
import {
  type Finding,
  LookingBack,
} from "../src/extensions/factory/looking-back/looking-back.ts";
import type { Run } from "../src/extensions/factory/looking-back/traces.ts";

const made: string[] = [];
after(() => {
  for (const folder of made) rmSync(folder, { recursive: true, force: true });
});

export function folder(name: string): string {
  const path = mkdtempSync(join(tmpdir(), `${name}-`));
  made.push(path);
  return path;
}

export const at = (minute: number) =>
  new Date(Date.UTC(2026, 11, 3, 9, minute)).toISOString();

// The made-up team's words, as its factory gives them.
export const TEAM: TeamWords = {
  names: ["Acme", "Garden Shop", "garden-shop", "app"],
  paths: ["/work/acme", "apps/garden-shop"],
};

export function world(
  options: {
    signals?: boolean;
    replies?: string[];
    kept?: object;
    team?: object;
  } = {},
) {
  const root = folder("retro");
  const file = join(root, "factory", "settings", "retrospectives.json");
  if (options.kept) {
    mkdirSync(join(root, "factory", "settings"), { recursive: true });
    writeFileSync(file, JSON.stringify(options.kept));
  }
  const teamFile = join(root, "factory", "looking-back.json");
  if (options.team) {
    mkdirSync(join(root, "factory"), { recursive: true });
    writeFileSync(teamFile, JSON.stringify(options.team));
  }
  const runs: Run[] = [];
  const asked: RunOptions[] = [];
  const replies = [...(options.replies ?? [])];
  const claude: Claude = {
    run(run) {
      asked.push(run);
      const reply = replies.shift();
      return Promise.resolve(
        reply === undefined
          ? { ok: false, text: "", error: "gone" }
          : { ok: true, text: reply },
      );
    },
  };
  const reported: NewSignal[] = [];
  const signals: SignalsPlug = {
    all: () => [],
    get: () => null,
    report: (signals) => {
      reported.push(...signals);
      return signals.map((signal, n): KobbleSignal => ({
        ...signal,
        id: `S-000${String(n + 1)}`,
        already: null,
      }));
    },
    change: (signal) => signal,
    interviews: () => [],
  };
  const posted: { title: string; body: string }[] = [];
  let changes = 0;
  const lookingBack = new LookingBack({
    file,
    teamFile,
    runs: () => runs,
    folders: () => [],
    slept: () => Promise.resolve([{ from: at(10), to: at(20) }]),
    claude,
    cwd: root,
    signals: () => (options.signals === false ? null : signals),
    kobble: {
      send: (title, body) => {
        posted.push({ title, body });
        return Promise.resolve({
          number: 140 + posted.length,
          url: `https://github.com/k/k/issues/${String(140 + posted.length)}`,
        });
      },
    },
    teamWords: () => TEAM,
    version: "0.15.3",
    changed: () => {
      changes++;
    },
    now: () => new Date(at(59)),
  });
  const kept = () =>
    (JSON.parse(readFileSync(file, "utf8")) as { findings: Finding[] })
      .findings;
  return {
    lookingBack,
    kept,
    runs,
    asked,
    reported,
    posted,
    changes: () => changes,
  };
}

export const finding = (key: string, where: string, card = 7) => ({
  key,
  card,
  title: `Title ${key}`,
  what: `What ${key}`,
  evidence: `Evidence ${key}`,
  where,
  why: `Why ${key}`,
});

export const answer = (...findings: object[]) => JSON.stringify({ findings });

export const run = (card: number, minute: number): Run => ({
  card,
  started: at(minute),
  ended: at(minute + 5),
  steps: [
    {
      step: "checks",
      outcome: "failed",
      at: at(minute + 4),
      note: "test timed out",
    },
  ],
});

export const byKey = (a: unknown[], b: unknown[]) =>
  String(a[0]).localeCompare(String(b[0]));

type World = ReturnType<typeof world>;

// Every finding kept, as [key, status, where it went].
export function looked(w: World) {
  return w.kept().map((one) => [one.key, one.status, one.sent?.to ?? null]);
}

export const switchedOn = {
  kept: { looked: [], findings: [], toKobble: "on" },
};
