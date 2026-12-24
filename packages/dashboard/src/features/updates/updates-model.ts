import type { TFunction } from "i18next";
import type { UpdatesView } from "../../api/schemas/updates.ts";
import { clockIn } from "../../i18n/format.ts";
import type { Locale } from "../../i18n/locale.ts";
import { ENGLISH } from "../../i18n/messages.ts";
import { updateReason, updateStep } from "../../i18n/server-texts.ts";

type UpdatesState = UpdatesView;
type Words = TFunction;

// The language things are said in: its words, and its clock.
export type Saying = { m: Words; locale: Locale };
const ENGLISH_SAYING: Saying = { m: ENGLISH, locale: "en" };

// What Settings › Updates says about new versions on GitHub, in plain words.
export type UpdatesSummary = {
  tone: "quiet" | "new" | "blocked";
  title: string;
  text: string;
  // Show the Update button.
  canUpdate: boolean;
  // The merged changes waiting, and the files in the way.
  changes: string[];
  files: string[];
  // Said quietly when changes are merged that the release this factory runs
  // does not have: they come with the next release, never by a press.
  nextRelease: string | null;
};

export function updatesSummary(
  updates: UpdatesState,
  saying: Saying = ENGLISH_SAYING,
): UpdatesSummary {
  const { titles, count } = updates.waiting;
  const more =
    count > titles.length
      ? [saying.m("updates.more", { count: count - titles.length })]
      : [];
  return {
    ...whatToSay(updates, saying),
    changes: updates.updating ? [] : [...titles, ...more],
    files: updates.blocked?.files ?? [],
    nextRelease:
      updates.release.unreleased > 0
        ? saying.m("updates.unreleased", { count: updates.release.unreleased })
        : null,
  };
}

function whatToSay(
  updates: UpdatesState,
  saying: Saying,
): Omit<UpdatesSummary, "changes" | "files" | "nextRelease"> {
  const { m } = saying;
  const { waiting, blocked } = updates;
  const changes = m("updates.changes", { count: waiting.count });
  if (updates.updating)
    return {
      tone: "new",
      title: updates.step
        ? `${updateStep(updates.step, m)}…`
        : m("updates.taking"),
      text: m("updates.restartNote"),
      canUpdate: false,
    };
  if (waiting.count > 0 && blocked)
    return {
      tone: "blocked",
      title: m("updates.blockedTitle", { changes }),
      text: m("updates.blockedText", {
        reason: updateReason(blocked.reason, m),
      }),
      canUpdate: false,
    };
  if (waiting.count > 0)
    return {
      tone: "new",
      title: m("updates.newTitle", { changes }),
      text: m("updates.newText"),
      canUpdate: true,
    };
  return {
    tone: "quiet",
    title: quietTitle(updates, saying),
    text: "",
    canUpdate: false,
  };
}

function quietTitle(updates: UpdatesState, { m, locale }: Saying): string {
  if (updates.looking && !updates.lastLookAt) return m("updates.looking");
  const looked = updates.lastLookAt
    ? m("updates.looked", { time: clockIn(locale, updates.lastLookAt) })
    : "";
  if (updates.offline) return m("updates.offline", { looked });
  const updated = updates.lastUpdate
    ? m("updates.updatedAt", { time: clockIn(locale, updates.lastUpdate.at) })
    : "";
  return m("updates.upToDate", { looked, updated });
}

// The row in the sidebar, only when something needs the owner or just
// happened: an update running, changes ready, changes that cannot be taken
// yet, a newer Kobble and its upgrade, or an update in the last ten minutes.
export type UpdateRow = {
  tone: "busy" | "new" | "blocked" | "release" | "done";
  title: string;
  text: string;
};

const JUST = 10 * 60_000;

export function updateRow(
  updates: UpdatesState,
  now = Date.now(),
  m: Words = ENGLISH,
): UpdateRow | null {
  return (
    changesRow(updates, m) ?? releaseRow(updates, m) ?? doneRow(updates, now, m)
  );
}

function changesRow(updates: UpdatesState, m: Words): UpdateRow | null {
  const { waiting, blocked } = updates;
  if (updates.updating)
    return {
      tone: "busy",
      title: m("updates.row.updating"),
      text: updates.step
        ? updateStep(updates.step, m)
        : m("updates.row.takingChanges"),
    };
  if (waiting.count === 0) return null;
  if (blocked)
    return {
      tone: "blocked",
      title: m("updates.row.cantYet"),
      text: updateReason(blocked.reason, m),
    };
  return {
    tone: "new",
    title: m("updates.row.ready", { count: waiting.count }),
    text: waiting.titles[0] ?? "",
  };
}

type Release = UpdatesState["release"];

// A newer Kobble shows while Kobble makes its pull request, when that
// stopped, while the pull request waits to be merged, and, where updates do
// not come by themselves, until the owner presses Upgrade.
function releaseRow(updates: UpdatesState, m: Words): UpdateRow | null {
  const { release } = updates;
  const version = release.newest;
  if (!version) return null;
  if (release.upgrading)
    return {
      tone: "busy",
      title: m("updates.row.upgrading", { version }),
      text: upgradeLine(release, m, updates.byItself),
    };
  if (release.problem)
    return {
      tone: "blocked",
      title: m("updates.row.stopped", { version }),
      text: problemLine(release.problem, m),
    };
  const { pullRequest } = release;
  if (pullRequest?.state === "OPEN")
    return {
      tone: "release",
      title: m("updates.row.release", { version }),
      text: upgradeLine(release, m, updates.byItself),
    };
  if (pullRequest || updates.byItself) return null;
  return {
    tone: "release",
    title: m("updates.row.release", { version }),
    text: m("updates.row.canUpgrade"),
  };
}

// Why the upgrade stopped, in a line.
function problemLine(
  problem: NonNullable<Release["problem"]>,
  m: Words,
): string {
  if (problem.why === "checks")
    return m("updates.release.failed.checks", { checks: problem.what });
  if (problem.why === "connection")
    return m("updates.release.failed.connection");
  return problem.what;
}

// Where the upgrade is, in a line: the sidebar row and the dialog.
export function upgradeLine(
  release: Release,
  m: Words,
  byItself: boolean,
): string {
  if (release.upgrading) return m(`updates.release.stage.${release.upgrading}`);
  if (release.problem)
    return m("updates.release.stopped", {
      problem: problemLine(release.problem, m),
    });
  const { pullRequest } = release;
  if (!pullRequest)
    return m(
      byItself ? "updates.release.byItself" : "updates.release.canUpgrade",
    );
  const { number } = pullRequest;
  if (pullRequest.state === "MERGED") return m("updates.release.merged");
  if (pullRequest.state === "CLOSED")
    return m("updates.release.closed", { number });
  return m("updates.release.waits", { number });
}

function doneRow(
  updates: UpdatesState,
  now: number,
  m: Words,
): UpdateRow | null {
  const last = updates.lastUpdate;
  if (!last || now - new Date(last.at).getTime() >= JUST) return null;
  return {
    tone: "done",
    title: m("updates.row.updated"),
    text: m("updates.row.updatedText", {
      changes: m("updates.changes", { count: last.count }),
    }),
  };
}
