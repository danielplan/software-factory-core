// What a command costs while it runs: the most memory it and everything it
// started held at once, and the processor time they took. Looked at every two
// seconds: straight from /proc on Linux, from `ps` on macOS. On Windows, and
// for a command that ends before the first look, nothing is known.

import { execFile } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { basename } from "node:path";

import { PS } from "./processes.ts";

export type Cost = {
  // The most memory held at once, in bytes.
  memory: number;
  // Processor time, in milliseconds: of all cores together.
  cpu: number;
  // What held the most memory at that moment, the largest first.
  largest: { name: string; memory: number }[];
};

export type Usage = {
  pid: number;
  parent: number;
  group: number;
  // Its own processor time and that of the programs it waited for, in ms.
  cpu: number;
  // Asked only of the command's own programs: reading it takes longer.
  memory: () => number;
  // The program and its arguments.
  command: () => string[];
};

const EVERY_MS = 2_000;
const NAMED = 3;

// Looks at the command from now on; the answer is what it cost until then.
export function costOf(
  pid: number | undefined,
  read: () => Promise<Usage[]> = readUsage,
  everyMs = EVERY_MS,
): () => Cost | undefined {
  if (!pid) return () => undefined;
  let cost: Cost | undefined;
  let looking = false;
  const look = async () => {
    if (looking) return;
    looking = true;
    try {
      cost = withLook(cost, startedIn(await read(), pid));
    } catch {
      // Not seen this time.
    } finally {
      looking = false;
    }
  };
  const timer = setInterval(() => void look(), everyMs);
  timer.unref();
  return () => {
    clearInterval(timer);
    return cost;
  };
}

// The command, what runs in its process group, and all they started.
export function startedIn(all: Usage[], pid: number): Usage[] {
  const children = new Map<number, Usage[]>();
  for (const one of all)
    children.set(one.parent, [...(children.get(one.parent) ?? []), one]);
  const found = new Set(
    all.filter((one) => one.pid === pid || one.group === pid),
  );
  // A set also goes over what is added on the way.
  for (const one of found)
    for (const child of children.get(one.pid) ?? []) found.add(child);
  return [...found];
}

// The most seen so far, with one more look.
export function withLook(
  before: Cost | undefined,
  programs: Usage[],
): Cost | undefined {
  if (programs.length === 0) return before;
  const held = programs.map((one) => ({ one, memory: one.memory() }));
  const memory = held.reduce((sum, { memory: own }) => sum + own, 0);
  const cpu = Math.max(
    before?.cpu ?? 0,
    programs.reduce((sum, one) => sum + one.cpu, 0),
  );
  if (before && before.memory >= memory) return { ...before, cpu };
  const byName = new Map<string, number>();
  for (const { one, memory: own } of held) {
    const name = nameOf(one.command());
    byName.set(name, (byName.get(name) ?? 0) + own);
  }
  const largest = [...byName]
    .map(([name, own]) => ({ name, memory: own }))
    .sort((a, b) => b.memory - a.memory)
    .slice(0, NAMED);
  return { memory, cpu, largest };
}

// A script or file a program was started with.
const FILE = /^[\w@./-]+$/;

// The program, and the file it was started with when there is one ("node
// eslint.js"). Nothing else of its arguments: they may hold a key.
export function nameOf([program = "", ...rest]: string[]): string {
  const name = basename(program.split(" ")[0] ?? "");
  const file = rest.find(
    (one) => !one.startsWith("-") && FILE.test(one) && /[./]/.test(one),
  );
  return [name, file ? basename(file) : ""].filter(Boolean).join(" ");
}

export function readUsage(): Promise<Usage[]> {
  if (process.platform === "win32") return Promise.resolve([]);
  if (process.platform === "linux") return Promise.resolve(fromProc());
  return new Promise((resolve) => {
    execFile(
      PS,
      // -S: with the processor time of the programs it waited for.
      ["-axSo", "pid=,ppid=,pgid=,rss=,time=,command="],
      { maxBuffer: 32 * 1024 * 1024 },
      (_error, stdout) => {
        resolve(usageOf(stdout));
      },
    );
  });
}

const KB = 1024;

// The programs in what `ps` lists.
export function usageOf(output: string): Usage[] {
  return output.split("\n").flatMap((line) => {
    const [pid, parent, group, rss, time, ...command] = line
      .trim()
      .split(/\s+/);
    if (!Number(pid) || !time) return [];
    return [
      {
        pid: Number(pid),
        parent: Number(parent),
        group: Number(group),
        cpu: msOf(time),
        memory: () => Number(rss) * KB,
        command: () => command,
      },
    ];
  });
}

// "1:02.50" or "1:00:02" as milliseconds.
const msOf = (time: string) =>
  time.split(":").reduce((sum, part) => sum * 60 + Number(part), 0) * 1000;

function fromProc(): Usage[] {
  return readdirSync("/proc").flatMap((name) => {
    const pid = Number(name);
    if (!Number.isInteger(pid)) return [];
    const read = (file: string) => {
      try {
        return readFileSync(`/proc/${name}/${file}`, "utf8");
      } catch {
        // It ended just now.
        return "";
      }
    };
    const stat = statOf(read("stat"));
    if (!stat) return [];
    return [
      {
        pid,
        ...stat,
        memory: () => ownMemory(read("status")),
        command: () => read("cmdline").split("\0").filter(Boolean),
      },
    ];
  });
}

// The kernel counts processor time in hundredths of a second.
const TICK_MS = 10;

// What /proc/<pid>/stat says, read after the program's name, which stands in
// brackets and may hold spaces.
export function statOf(
  stat: string,
): Pick<Usage, "parent" | "group" | "cpu"> | null {
  const [, parent, group, ...rest] = stat
    .slice(stat.lastIndexOf(")") + 2)
    .split(" ");
  if (!group) return null;
  const ticks = rest.slice(8, 12).reduce((sum, one) => sum + Number(one), 0);
  return {
    parent: Number(parent),
    group: Number(group),
    cpu: ticks * TICK_MS,
  };
}

// The memory only this program holds, also where it was moved to the disk:
// what programs share would otherwise count once for each.
export function ownMemory(status: string): number {
  return ["RssAnon", "RssShmem", "VmSwap"]
    .map((field) => new RegExp(`^${field}:\\s+(\\d+)`, "m").exec(status)?.[1])
    .reduce((sum, kb) => sum + Number(kb ?? 0) * KB, 0);
}
