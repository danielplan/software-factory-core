// Updates in the factory: the owner's folder follows GitHub's main (see
// project-updates.ts), looked at every few minutes once a factory is open.
// After an update, by a press or by itself: what the changes need is
// installed when their package files changed; when that brings a new
// Kobble, or the Kobble on disk is no longer the one this factory runs
// (installed some other way: a pull and an install by hand), the factory
// itself starts again on it (with the products that ran); otherwise the
// products that run start again. An update that finds nothing new still
// looks at the Kobble on disk. Beside it, whether a
// newer Kobble is out, and Kobble making the pull request of its upgrade
// itself and, where updates come by themselves, merging it, so a release
// reaches every computer with nobody doing anything (kobble-release.ts,
// self-upgrade.ts). The sidebar shows it when something
// needs the owner; Settings › Updates has the switch.

import {
  chooseUpdatesByItself,
  FACTORY_FOLDER,
  hasFactory,
  updatesByItself,
} from "@software-factory/core";
import { join } from "node:path";

import type { Route } from "../http.ts";
import { on } from "../asked.ts";
import type { PullRequest } from "../code-host.ts";
import type { UpgradeStage } from "./self-upgrade.ts";
import { KobbleReleases, type ReleaseView } from "./kobble-release.ts";
import { KobbleNotes, type KobbleNotesOptions } from "./kobble-notes.ts";
import {
  type AfterUpdate,
  type Git,
  ProjectUpdates,
  type UpdatesState,
} from "./project-updates.ts";

export type UpdatesView = UpdatesState & {
  // `unreleased`: the changes merged since the release this factory runs,
  // which a factory that runs a release takes only with the next one.
  release: ReleaseView & { unreleased: number };
};

export type UpdatesOptions = {
  project: string;
  // The products that run now, to start again after an update.
  restartRunning: () => Promise<void>;
  // npm install in the project.
  install: () => Promise<void>;
  // True when the project's package.json pins another Kobble than the one
  // this factory runs.
  newKobble: () => boolean;
  // True when the Kobble installed where this factory's code is, on disk,
  // is another one than the one this process runs from memory: a factory
  // left on it serves the new page with its old answers, which the page
  // cannot read (running-kobble.ts). None: never.
  oldKobble?: () => boolean;
  // How many changes are merged since the release this factory runs
  // (Kobble's own factory, whose folder follows main while it runs the
  // release); 0 where there is nothing to say.
  unreleased?: () => Promise<number>;
  // The factory starting again on the Kobble now installed; none where the
  // factory cannot.
  restartFactory?: () => Promise<void>;
  // True while a kobold is at work (an agent's turn, a card the builder is
  // on): the factory starts again only once none is, so no work is cut off.
  // None: it starts again at once.
  working?: () => boolean;
  // The builder takes no new card while a new Kobble waits (a reason), and
  // takes cards again (null) if starting again fails.
  hold?: (why: string | null) => void;
  // How long to wait between two looks at whether the kobolds are done.
  waitMs?: number;
  releases: KobbleNotesOptions & {
    tags: () => Promise<string[] | null>;
    // The pull request from a branch on the project's code host.
    pullRequest?: (branch: string) => Promise<PullRequest | null>;
    // Merges the upgrade's pull request; none where it cannot be merged.
    merge?: (number: number) => Promise<void>;
    // Makes the upgrade's pull request; none where it cannot be made.
    upgrade?: (
      from: string,
      to: string,
      say: (stage: UpgradeStage) => void,
    ) => Promise<PullRequest>;
  };
  onChange: () => void;
  git?: Git;
  everyMs?: number;
};

// The files whose change means npm install.
const PACKAGE_FILES = /(^|\/)package(-lock)?\.json$/;

// What the update row says while the new Kobble waits for the kobolds.
export const WAITING_FOR_KOBOLDS =
  "The new Kobble starts when the kobolds are done";

type AfterOptions = Pick<
  UpdatesOptions,
  | "install"
  | "newKobble"
  | "oldKobble"
  | "restartFactory"
  | "restartRunning"
  | "working"
  | "hold"
  | "waitMs"
>;

export function afterUpdate(options: AfterOptions): AfterUpdate {
  return async (changed, say) => {
    const packages = changed.some((file) => PACKAGE_FILES.test(file));
    if (packages) {
      say("Installing what the changes need");
      await options.install();
    }
    if (await startedAgain(options, packages, say)) return;
    say("Starting the products again");
    await options.restartRunning();
  };
}

// An update that found nothing new: the factory still starts again when
// the Kobble on disk changed under it (Coval, 11 Dec: the upgrade came by
// a pull by hand, and the factory ran the old Kobble for hours).
export function whenCurrent(
  options: AfterOptions,
): (say: (step: string) => void) => Promise<void> {
  return async (say) => {
    await startedAgain(options, false, say);
  };
}

// The factory starting again on the Kobble now installed, when there is a
// new one: pinned by the update's package files, or on disk.
async function startedAgain(
  options: AfterOptions,
  packages: boolean,
  say: (step: string) => void,
): Promise<boolean> {
  if (!options.restartFactory) return false;
  const newer =
    (packages && options.newKobble()) || options.oldKobble?.() === true;
  if (!newer) return false;
  await untilDone(options, say);
  say("Starting the factory again on the new Kobble");
  try {
    await options.restartFactory();
  } catch (error) {
    options.hold?.(null);
    throw error;
  }
  return true;
}

// Starting again closes every agent's turn and the builder's card with it
// (Coval, 8 Dec: two builds cut off and stuck). So while a kobold works the
// builder takes no new card, and the factory waits until all are done.
async function untilDone(
  options: Pick<UpdatesOptions, "working" | "hold" | "waitMs">,
  say: (step: string) => void,
): Promise<void> {
  const { working } = options;
  options.hold?.(WAITING_FOR_KOBOLDS);
  if (!working?.()) return;
  say(WAITING_FOR_KOBOLDS);
  const ms = options.waitMs ?? 10_000;
  while (working())
    await new Promise((done) => {
      setTimeout(done, ms);
    });
}

// The folder following GitHub's main, with the switch kept in the factory.
function projectUpdates(options: UpdatesOptions, factory: string) {
  return new ProjectUpdates({
    root: options.project,
    choice: {
      read: () => hasFactory(factory) && updatesByItself(factory),
      write: (yes: boolean) => {
        chooseUpdatesByItself(factory, yes);
      },
    },
    after: afterUpdate(options),
    whenCurrent: whenCurrent(options),
    ...(options.git ? { git: options.git } : {}),
  });
}

// The changes merged since the running release, counted again after every
// look and update, not on every change of the state.
function unreleasedCount(options: UpdatesOptions, updates: ProjectUpdates) {
  let now = 0;
  let counted = "";
  return {
    now: () => now,
    count: () => {
      if (!options.unreleased) return;
      const { lastLookAt, lastUpdate, updating } = updates.state;
      const moment = `${lastLookAt}|${lastUpdate?.at}`;
      if (moment === counted || updating) return;
      counted = moment;
      void options.unreleased().then((found) => {
        if (found === now) return;
        now = found;
        options.onChange();
      });
    },
  };
}

export function servedUpdates(options: UpdatesOptions) {
  const factory = join(options.project, FACTORY_FOLDER);
  const updates = projectUpdates(options, factory);
  const releases = new KobbleReleases({
    ...options.releases,
    // A newer Kobble comes by itself when the team's updates do.
    byItself: () => updates.state.byItself,
    // Merged by itself: taken, installed and started again on at once.
    onMerged: () => void updates.update(),
    onChange: options.onChange,
  });
  const unreleased = unreleasedCount(options, updates);
  updates.subscribe(() => {
    unreleased.count();
    options.onChange();
  });
  const notes = new KobbleNotes(options.releases);
  const view = (): UpdatesView => ({
    ...updates.state,
    release: { ...releases.view(), unreleased: unreleased.now() },
  });
  let stops: (() => void)[] = [];
  const routes: Record<string, Route> = {
    "GET /api/updates": view,
    // What each Kobble release changed, in the page's language.
    "GET /api/updates/whats-new": (_body, url) =>
      notes.view(url.searchParams.get("language") ?? "en", releases.status()),
    "POST /api/updates/look": async () => {
      await Promise.all([updates.look(), releases.look()]);
    },
    "POST /api/updates/update": () => updates.update(),
    // Kobble makes the pull request of its upgrade to the newest release.
    // It answers at once; the view follows it (kobble-release.ts).
    "POST /api/updates/upgrade-kobble": () => {
      releases.upgrade();
      return view();
    },
    "POST /api/updates/by-itself": (body) => {
      updates.chooseByItself(on(body));
    },
  };
  return {
    routes,
    start: () => {
      if (!hasFactory(factory)) return;
      unreleased.count();
      void updates.look();
      stops = [updates.follow(options.everyMs), releases.follow()];
    },
    close: () => {
      for (const stop of stops) stop();
      stops = [];
    },
  };
}
