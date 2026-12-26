// The Shipping page's routes: the coming release (what was merged since the
// last one, and the number and notes that would ship for it) with the past
// releases; the number typed and the notes changed in words; and shipping
// it. Parcel packs what is merged by itself (tick), so reading the page
// asks no kobold. Like every button, a POST is answered only from the
// factory's page (app/server.ts); a release made is told on the page's
// stream.

import { join } from "node:path";

import {
  type Claude,
  type Extension,
  FACTORY_FOLDER,
} from "@software-factory/core";

import type { Route } from "../../http.ts";
import { field } from "../../asked.ts";
import { cardsFor, type TaskBoards } from "../../cards/cards-for.ts";
import {
  codeHostFor,
  type CodeHosts,
  type ReleaseRun,
} from "../../code-host.ts";
import { Refused } from "../../refused.ts";
import { type Coming, comingOf, type MainState, mainState } from "./coming.ts";
import { judgeWith } from "./judge.ts";
import type { Merged } from "./notes.ts";
import { checkNumber } from "./numbers.ts";
import { keyOf, packedFile, Parcel } from "./pack.ts";
import { type AfterRelease, ReleaseHook } from "./release-hook.ts";
import {
  type Past,
  productReleases,
  type Releases,
} from "./product-releases.ts";
import { makeRelease, nothingFor } from "./ship.ts";
import { keptVersions } from "./versions.ts";

type Options = {
  project: string;
  // Where work is tracked: its board names the repository (the `tasks`
  // slot).
  boards: TaskBoards;
  // Where the code lives: its host makes the releases (the `code` slot).
  hosts: CodeHosts;
  extensions: Extension[];
  claude: Claude;
  // Tells the page that releases changed.
  changed: (what: string) => void;
  // Waits this long (ms) between two readings of the code host; only the
  // tests change it.
  pause?: (ms: number) => Promise<void>;
};

export type ReleasesView =
  | { connected: false; problem: string }
  | {
      connected: true;
      repository: string;
      // The last release's number; none before the first.
      last: string | null;
      coming: Coming & {
        merged: Omit<Merged, "body">[];
        // The version the code on the main branch says, when it is ahead of
        // the last release: the only number a release can take.
        declared: string | null;
        // The code keeps the last release's version, so shipping raises it
        // first, in a pull request of its own.
        raises: boolean;
      };
      past: Past[];
      // What the last release started on the code host, which rolls it out;
      // none for a project without such workflows.
      runs: ReleaseRun[];
      // The number the release in the making raises the code's version to;
      // none otherwise.
      raising: string | null;
      // Whether the project runs its own release.after hook once a release
      // is made, and how the last one went (release-hook.ts); none yet.
      hook: boolean;
      after: AfterRelease | null;
    };

export const NO_REPOSITORY =
  "No GitHub repository is connected yet, and releases need one. Connect one in [Settings](/settings), under Where work is tracked.";

// How often Parcel looks whether something new was merged. It packs once
// two looks in a row found the same, so several merges close together are
// packed once.
export const LOOK_EVERY_MS = 2 * 60_000;

export function releasesExtension(options: Options) {
  const factory = join(options.project, FACTORY_FOLDER);
  const changed = () => {
    options.changed("releases");
  };
  const parcel = new Parcel(
    packedFile(factory),
    judgeWith(options.claude, options.project),
    changed,
  );
  const hook = new ReleaseHook({
    project: options.project,
    changed: options.changed,
  });
  const kept = keptVersions();
  // `fresh`: the code's version read again, not the one read a moment ago.
  const found = (fresh: boolean) =>
    releasesFor(options, factory, (repository, releases) =>
      kept(repository, releases, fresh),
    );
  const now = async (fresh: boolean) => {
    const one = found(fresh);
    if ("problem" in one) throw new Refused(one.problem);
    const main = await mainState(one.releases, one.repository);
    return { ...one, main };
  };
  const page: Page = { found, now, parcel, hook, changed, raising: null };
  const routes: Record<string, Route> = {
    "GET /api/releases": () => viewOf(page),
    ...packingRoutes(page),
    ...shippingRoutes(page),
  };
  return { routes, ...looking(found, parcel) };
}

// What the routes work with.
type Page = {
  found: (fresh: boolean) => Found;
  now: (fresh: boolean) => Promise<{
    releases: Releases;
    repository: string;
    main: MainState;
  }>;
  parcel: Parcel;
  hook: ReleaseHook;
  changed: () => void;
  // The number whose version pull request goes through now.
  raising: string | null;
};

async function viewOf(page: Page): Promise<ReleasesView> {
  const one = page.found(false);
  if ("problem" in one) return { connected: false, problem: one.problem };
  const [main, past] = await Promise.all([
    mainState(one.releases, one.repository),
    one.releases.past(),
  ]);
  void page.parcel.pack(main.state);
  const { merged, declared, last } = main.state;
  // Read each time, never kept; a host that cannot say shows none.
  const runs = last ? await one.releases.runs(last).catch(() => []) : [];
  return {
    connected: true,
    repository: one.repository,
    last,
    coming: {
      ...comingOf(main, page.parcel),
      merged: merged.map(({ body: _body, ...one }) => one),
      declared,
      raises: main.keeps !== null,
    },
    past,
    runs,
    raising: page.raising,
    hook: page.hook.declared(),
    after: page.hook.shown(),
  };
}

// The number typed and the notes changed.
function packingRoutes({ now, parcel, changed }: Page): Record<string, Route> {
  return {
    // A number typed; the suggested one typed back is no choice of one's own.
    "POST /api/releases/number": async (body) => {
      const { main } = await now(false);
      const { last, declared } = main.state;
      const wanted = field(body, "number");
      const number = checkNumber(wanted, last, main.tags, declared);
      const { suggested } = comingOf(main, parcel);
      parcel.setNumber(number === suggested ? null : number, last);
      changed();
      return {};
    },
    // The notes changed as the team says, in their own words.
    "POST /api/releases/change": async (body) => {
      const wish = field(body, "line").trim();
      if (!wish) throw new Refused("Say what to change.");
      const { main } = await now(false);
      if (main.state.merged.length === 0)
        throw new Refused(nothingFor(main.state.last));
      if (!(await parcel.change(main.state, wish)))
        throw new Refused("Parcel could not change it just now. Try again.");
      return {};
    },
  };
}

// Shipping, and running again what failed on the way.
function shippingRoutes(page: Page): Record<string, Route> {
  const { now, parcel, hook, changed } = page;
  const tellRaising = (number: string | null) => {
    page.raising = number;
    changed();
  };
  const lastRelease = async () => {
    const { main, releases } = await now(false);
    return { last: main.state.last, releases };
  };
  return {
    // Ship it, and tell the page.
    "POST /api/releases": async (body) => {
      const { main, releases } = await now(true);
      const number = await makeRelease(
        releases,
        main,
        comingOf(main, parcel),
        { number: field(body, "number"), seen: field(body, "seen") },
        tellRaising,
      );
      parcel.unpack();
      changed();
      hook.start(number);
      return { number };
    },
    // A failed run of the last release, run again.
    "POST /api/releases/runs/again": async (body) => {
      const { last, releases } = await lastRelease();
      const id = Number(field(body, "id"));
      const run = last
        ? (await releases.runs(last)).find((found) => found.id === id)
        : undefined;
      if (run?.state !== "failed")
        throw new Refused("That run did not fail, or it is not there.");
      await releases.runAgain(run.id);
      changed();
      return {};
    },
    // The release.after hook again, for the last release (after it failed).
    "POST /api/releases/after": async () => {
      const { last } = await lastRelease();
      if (!last) throw new Refused("There is no release yet to run it for.");
      if (!hook.start(last))
        throw new Refused(
          hook.declared()
            ? "It is running already."
            : "factory.json declares no release.after hook.",
        );
      return { number: last };
    },
  };
}

// Parcel's own looks for new merges, while the factory runs.
function looking(found: (fresh: boolean) => Found, parcel: Parcel) {
  let seen = "";
  let timer: NodeJS.Timeout | undefined;
  const tick = async () => {
    const one = found(false);
    if ("problem" in one) return;
    const { state } = await mainState(one.releases, one.repository);
    const key = keyOf(state);
    if (key === seen) await parcel.pack(state);
    seen = key;
  };
  return {
    tick,
    start: () => {
      timer = setInterval(() => {
        // A host that cannot be read now is read the next time.
        tick().catch(() => {});
      }, LOOK_EVERY_MS);
      timer.unref();
    },
    stop: () => {
      clearInterval(timer);
    },
  };
}

type Found = { repository: string; releases: Releases } | { problem: string };

// The repository's releases on its code host, or why there are none; the
// version its code says, as `declared` gives it (kept a short while).
function releasesFor(
  options: Options,
  factory: string,
  declared: (repository: string, releases: Releases) => Releases["declared"],
): Found {
  const board = cardsFor(factory, options.boards);
  if ("problem" in board) return { problem: NO_REPOSITORY };
  const host = codeHostFor(
    factory,
    options.extensions,
    options.hosts,
    board.repository,
  );
  if ("problem" in host) return host;
  const releases = productReleases(host, options.pause);
  return {
    repository: board.repository,
    releases: {
      ...releases,
      declared: declared(board.repository, releases),
    },
  };
}
