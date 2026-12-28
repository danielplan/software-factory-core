// Updates for the session's project: after an update, the products that
// run start again, so the new version is what the owner sees; a new Kobble
// in package.json is installed and the factory starts again on it. A newer
// Kobble is upgraded by Kobble itself, as a pull request made in a working
// copy of its own (self-upgrade.ts).

import {
  CORE_VERSION,
  FACTORY_FOLDER,
  run,
  Workspace,
} from "@software-factory/core";
import { existsSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

import type { Restarts } from "./restarts.ts";
import { cardsFor, type TaskBoards } from "../cards/cards-for.ts";
import {
  type CodeHost,
  codeHostFor,
  type CodeHosts,
  kobbleHome,
} from "../code-host.ts";
import { homeOf } from "../prototypes/copies.ts";
import { CORE_PACKAGE } from "../pin-core.ts";
import { type AtWork, together } from "../plugs/extension.ts";
import type { Session } from "../session.ts";
import { pinnedRelease } from "./kobble-release.ts";
import {
  type SelfUpgradeSteps,
  type UpgradeStage,
  upgradeKobble,
} from "./self-upgrade.ts";
import { hostNotes, offlineNotes } from "./kobble-notes.ts";
import { otherKobbleOnDisk, unreleasedChanges } from "./running-kobble.ts";
import { servedUpdates } from "./served.ts";
import { roomForUpgradeCopy } from "./upgrade-room.ts";

// What one project's factory brings to a restart of the whole of Kobble.
export type RestartSeat = {
  restarts: Restarts;
  name: string;
  // What the installed extensions are doing (app/plug-board.ts).
  atWork: () => AtWork | null;
  // Tells the open pages that the factory starts again.
  ending: () => void;
  // The version on disk when it is not the running one (a test's stand-in).
  onDisk?: () => string | null;
};

export function updatesOf(
  session: Session,
  onChange: () => void,
  // Where work is tracked: the project's repository is the board's.
  boards: TaskBoards,
  // The code hosts, by the extension that fills the `code` slot: Kobble's
  // own releases are read through the one in use.
  hosts: CodeHosts,
  seat?: RestartSeat,
) {
  const { project } = session.options;
  const home = kobbleHome(hosts, join(project, FACTORY_FOLDER));
  const updates = servedUpdates({
    project,
    onChange,
    restartRunning: async () => {
      const launcher = launcherOf(session);
      if (!launcher) return;
      for (const part of launcher.state())
        if (part.area === "products" && part.light === "running")
          await launcher.restart(part.id);
    },
    install: async () => {
      await run("npm", ["install", "--no-audit", "--no-fund"], {
        cwd: project,
      });
    },
    ...(seat ? restartsFor(seat) : {}),
    unreleased: () => unreleasedChanges(project),
    releases: {
      current: projectRelease(project),
      tags: () => releaseTags(home?.host.cloneUrl),
      offline: () => offlineNotes(import.meta.dirname),
      online: () =>
        hostNotes(kobbleReleases(session, hosts, home?.repository ?? "")),
      ...upgradeOf(session, boards, hosts, home?.host.compareLink),
    },
  });
  const leave = seat && joined(session, seat, updates);
  return {
    ...updates,
    close: () => {
      leave?.();
      updates.close();
    },
  };
}

// Asking for a restart, only when the version on disk is another one.
function restartsFor(seat: RestartSeat) {
  const onDisk = seat.onDisk ?? otherKobbleOnDisk;
  return {
    newVersion: () => {
      const to = onDisk();
      return to === null ? null : { from: CORE_VERSION, to };
    },
    askRestart: (version: { from: string; to: string }) =>
      seat.restarts.ask({ project: seat.name, ...version }),
  };
}

// The project's factory, as the restart asks it: a kobold in a turn, what
// the extensions are on, and Kobble's own install or upgrade here.
function joined(
  session: Session,
  seat: RestartSeat,
  updates: ReturnType<typeof servedUpdates>,
): () => void {
  return seat.restarts.join({
    name: seat.name,
    folder: session.options.project,
    atWork: () =>
      together([
        session.options.coach.claude.working?.() ? { cards: [] } : null,
        seat.atWork(),
        updates.atWork(),
      ]),
    hold: (why) => {
      session.plugged.plug("work")?.hold(why);
    },
    waits: updates.waits,
    ending: seat.ending,
    parts: () =>
      (launcherOf(session)?.state() ?? [])
        .filter((part) => part.light === "running")
        .map((part) => part.id),
  });
}

// Kobble's release tags, as git lists them from the repository that keeps
// Kobble (no sign-in needed); null when it cannot be read.
async function releaseTags(cloneUrl: string | undefined) {
  if (!cloneUrl) return null;
  try {
    const out = await run(
      "git",
      ["ls-remote", "--tags", cloneUrl, "release-*"],
      {
        env: { GIT_TERMINAL_PROMPT: "0" },
      },
    );
    return out.split("\n");
  } catch {
    return null;
  }
}

// Kobble's upgrade on the project's code host: its pull request, and
// making it (self-upgrade.ts).
function upgradeOf(
  session: Session,
  boards: TaskBoards,
  hosts: CodeHosts,
  // Kobble's changes between two versions, as a link on its own host.
  changes?: (from: string, to: string) => string,
) {
  const { project } = session.options;
  return {
    pullRequest: (branch: string) => {
      const host = projectHost(session, boards, hosts);
      return host ? host.find(branch) : Promise.resolve(null);
    },
    merge: async (number: number) => {
      const merge = projectHost(session, boards, hosts)?.merge;
      if (!merge)
        throw new Error("where the code lives cannot merge pull requests");
      await merge(number);
    },
    upgrade: (from: string, to: string, say: (stage: UpgradeStage) => void) => {
      const host = projectHost(session, boards, hosts);
      if (!host)
        return Promise.reject(
          new Error(
            "Kobble cannot open a pull request here: connect the board and where the code lives first.",
          ),
        );
      return upgradeKobble(
        from,
        to,
        { ...upgradeSteps(project, host), ...(changes ? { changes } : {}) },
        say,
      );
    },
  };
}

// The release the project's factory is on: the one its package.json pins,
// even when this Kobble runs from another copy; else this Kobble's.
function projectRelease(project: string): string {
  return pinnedRelease(pinnedKobble(project)) ?? CORE_VERSION;
}

function launcherOf(session: Session) {
  try {
    return session.launcherOrRefuse();
  } catch {
    return null;
  }
}

// The Kobble the project's package.json pins (github:…#release-0.12.0), or
// null when it pins none.
function pinnedKobble(project: string): string | null {
  const file = join(project, "package.json");
  if (!existsSync(file)) return null;
  const data = JSON.parse(readFileSync(file, "utf8")) as Record<
    string,
    Record<string, string> | undefined
  >;
  return (
    data.optionalDependencies?.[CORE_PACKAGE] ??
    data.devDependencies?.[CORE_PACKAGE] ??
    data.dependencies?.[CORE_PACKAGE] ??
    null
  );
}

// The project's own code host, where its GitHub Action opens the upgrade's
// pull request; none before there is a board or a code host.
function projectHost(session: Session, boards: TaskBoards, hosts: CodeHosts) {
  const factory = join(session.options.project, FACTORY_FOLDER);
  const board = cardsFor(factory, boards);
  if ("problem" in board) return null;
  const host = codeHostFor(
    factory,
    session.options.available.extensions,
    hosts,
    board.repository,
  );
  return "problem" in host ? null : host;
}

// The upgrade's steps for real: a working copy of its own next to the
// owner's checkout, like the builder's, commands run there through the
// project's git hooks.
function upgradeSteps(project: string, host: CodeHost): SelfUpgradeSteps {
  return {
    project: basename(project),
    find: host.find,
    open: host.open,
    baseBranch: host.baseBranch,
    copy: async (branch) => {
      const workspaces = join(
        dirname(project),
        `${basename(project)}-factory-copies`,
      );
      await roomForUpgradeCopy(project, workspaces);
      const copy = new Workspace(
        {
          source: project,
          workspaces,
          ownCopies: [homeOf(project)],
          baseBranch: await host.baseBranch(),
        },
        "kobble-upgrade",
      );
      await copy.prepareSharedBranch(branch);
      return copy.path;
    },
    run: (folder, command, args) => run(command, args, { cwd: folder }),
  };
}

// Kobble's own releases (its repository), through the code host of the
// factory's `code` slot; none before there is a factory, or without a code
// host.
function kobbleReleases(
  session: Session,
  hosts: CodeHosts,
  repository: string,
) {
  const host = codeHostFor(
    join(session.options.project, FACTORY_FOLDER),
    session.options.available.extensions,
    hosts,
    repository,
  );
  return "problem" in host ? null : host.releases;
}
