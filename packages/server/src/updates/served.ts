// Updates in the factory: the owner's folder follows GitHub's main (see
// project-updates.ts), looked at every few minutes once a factory is open.
// After an update, by a press or by itself: what the changes need is
// installed when their package files changed; when that brings a new
// Kobble, the factory itself starts again on it (with the products that
// ran); otherwise the products that run start again. Beside it, whether a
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

export type UpdatesView = UpdatesState & { release: ReleaseView };

export type UpdatesOptions = {
  project: string;
  // The products that run now, to start again after an update.
  restartRunning: () => Promise<void>;
  // npm install in the project.
  install: () => Promise<void>;
  // True when the project's package.json pins another Kobble than the one
  // this factory runs.
  newKobble: () => boolean;
  // The factory starting again on the Kobble now installed; none where the
  // factory cannot.
  restartFactory?: () => Promise<void>;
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

export function afterUpdate(
  options: Pick<
    UpdatesOptions,
    "install" | "newKobble" | "restartFactory" | "restartRunning"
  >,
): AfterUpdate {
  return async (changed, say) => {
    if (changed.some((file) => PACKAGE_FILES.test(file))) {
      say("Installing what the changes need");
      await options.install();
      if (options.newKobble() && options.restartFactory) {
        say("Starting the factory again on the new Kobble");
        await options.restartFactory();
        return;
      }
    }
    say("Starting the products again");
    await options.restartRunning();
  };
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
    ...(options.git ? { git: options.git } : {}),
  });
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
  updates.subscribe(() => {
    options.onChange();
  });
  const notes = new KobbleNotes(options.releases);
  const view = (): UpdatesView => ({
    ...updates.state,
    release: releases.view(),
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
      void updates.look();
      stops = [updates.follow(options.everyMs), releases.follow()];
    },
    close: () => {
      for (const stop of stops) stop();
      stops = [];
    },
  };
}
