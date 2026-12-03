// What Tinker's message in the chat says, worked out from its job and the
// prototype's run: its headline, the time it took (or takes so far), and
// whether it is still at work. Kept apart from the component so it is
// checked on its own.

import type { TFunction } from "i18next";

import type { ExplorationPage, VersionRun } from "../../api/client.ts";

type Job = NonNullable<ExplorationPage["talk"]["messages"][number]["job"]>;

// Where Tinker's job stands now: a job still marked at work whose prototype
// is not being made any more stopped (the factory closed on it).
export type JobNow = Job["state"] | "stopped";

export function jobNow(job: Job, run: VersionRun | undefined): JobNow {
  if (job.state !== "working") return job.state;
  return run?.making ? "working" : "stopped";
}

export function headlineOf(job: Job, now: JobNow, t: TFunction): string {
  const key = job.prototype;
  const made = job.act === "make";
  switch (now) {
    case "working":
      return made
        ? t("explore.tinker.making", { key })
        : t("explore.tinker.changing", { key });
    case "done":
      return made
        ? t("explore.tinker.made", { key })
        : t("explore.tinker.changed", { key });
    case "down":
      return t("explore.tinker.down", { key });
    case "failed":
      return made
        ? t("explore.tinker.failedMake", { key })
        : t("explore.tinker.failedChange", { key });
    case "stopped":
      return t("explore.tinker.stopped", { key });
  }
}

// How long, in seconds: "34 s", or "2 min 5 s".
export function timeOf(seconds: number, t: TFunction): string {
  const whole = Math.max(0, Math.round(seconds));
  if (whole < 60) return t("explore.tinker.seconds", { seconds: whole });
  return t("explore.tinker.minutes", {
    minutes: Math.floor(whole / 60),
    seconds: whole % 60,
  });
}

// The time Tinker's job took, or takes so far while it works; none once it
// stopped without saying.
export function clockOf(job: Job, now: JobNow, at: number): number | null {
  if (now === "working") return (at - Date.parse(job.since)) / 1000;
  return job.seconds ?? null;
}
