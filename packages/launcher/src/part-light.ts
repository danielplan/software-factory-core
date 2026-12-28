// The light of one part (stopped, starting, running, problem, or none for a
// part with nothing to start or check) and what a screen shows of it. Plain
// data and the rules for changing it; the launcher decides when.

import type { Part, PartType } from "@software-factory/core";

import type { Program } from "./programs.ts";

export type Light = "running" | "starting" | "stopped" | "problem" | "none";

export type Problem = { title: string; text: string; details: string[] };

export type PartView = {
  id: string;
  name: string;
  area: Part["area"];
  does: string;
  // Its type (a screen, a backend, …), when its kit or product says.
  type: PartType | null;
  dependsOn: string[];
  start: Part["start"];
  light: Light;
  // What it is doing while it starts ("Installing packages").
  step: string | null;
  problem: Problem | null;
  link: string | null;
  // Where the owner's phone opens it (Expo Go), while it runs and devices
  // on the network are let in; none otherwise.
  phone: string | null;
  canStart: boolean;
  canStop: boolean;
  // Started outside the factory: it runs, but the factory cannot stop it.
  outside: boolean;
};

export type NewProblem = { title: string; text: string; details?: string[] };

// What the launcher keeps about one part.
export type PartLight = {
  light: Light;
  step: string | null;
  problem: Problem | null;
  outside: boolean;
  // This launcher started its program, now or earlier: it may be restarted
  // for a check, also after it stopped or failed.
  launched: boolean;
  program: Program | null;
  // The last lines its latest program wrote, kept after it stopped.
  written: string[] | null;
  stopping: boolean;
  starting: Promise<void> | null;
};

export function newPartLight(part: Part): PartLight {
  return {
    light: part.run || part.health ? "stopped" : "none",
    step: null,
    problem: null,
    outside: false,
    launched: false,
    program: null,
    written: null,
    stopping: false,
    starting: null,
  };
}

export function setLight(
  inner: PartLight,
  light: Light,
  step: string | null,
): void {
  inner.light = light;
  inner.step = step;
  if (light !== "problem") inner.problem = null;
}

export function failLight(inner: PartLight, problem: NewProblem): void {
  inner.problem = { details: [], ...problem };
  inner.light = "problem";
  inner.step = null;
}

export function resetLight(inner: PartLight): void {
  inner.light = "stopped";
  inner.step = null;
  inner.problem = null;
  inner.outside = false;
}

export function viewOf(
  part: Part,
  inner: PartLight,
  link: string | null,
  port: number | null = null,
): PartView {
  return {
    id: part.id,
    name: part.name,
    area: part.area,
    does: part.does,
    type: part.type ?? null,
    dependsOn: part.dependsOn,
    start: part.start,
    light: inner.light,
    step: inner.step,
    problem: inner.problem,
    link,
    phone: phoneOf(part, inner, port),
    // A part that starts with others has no buttons, but can be tried
    // again after a problem.
    canStart:
      part.start !== "never" &&
      Boolean(part.run) &&
      (inner.light === "problem" ||
        (inner.light === "stopped" && part.start !== "with")),
    canStop:
      part.start !== "with" &&
      !inner.outside &&
      Boolean(inner.program || inner.starting),
    outside: inner.outside,
  };
}

// The address a phone opens a running phone app at, in Expo Go: this
// computer's address on the network, which the factory gives its programs
// in FACTORY_LAN_HOST when it lets devices in (server/src/app/reach.ts).
export function phoneOf(
  part: Part,
  inner: PartLight,
  port: number | null,
  host = process.env.FACTORY_LAN_HOST,
): string | null {
  if (part.phone !== "expo-go" || inner.light !== "running") return null;
  if (!host || port === null) return null;
  return `exp://${host}:${String(port)}`;
}
