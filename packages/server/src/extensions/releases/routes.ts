// The Releases page's routes: the coming release (what was merged since the
// last one, and once the team prepared it, the number the kobold suggests,
// why, and the notes it drafted) with the past releases; preparing a
// release, the only time the kobold is asked; and making one. Like every
// button, a POST is answered only from the factory's page (app/server.ts);
// a release made is told on the page's stream.

import { join } from "node:path";

import {
  type Claude,
  type Extension,
  FACTORY_FOLDER,
  type ReleaseNotes,
} from "@software-factory/core";

import type { Route } from "../../http.ts";
import { field } from "../../asked.ts";
import { cardsFor, type TaskBoards } from "../../cards/cards-for.ts";
import { codeHostFor, type CodeHosts } from "../../code-host.ts";
import { Refused } from "../../refused.ts";
import { Judge } from "./judge.ts";
import { bodyOf, listedNotes, type Merged } from "./notes.ts";
import { type AfterRelease, ReleaseHook } from "./release-hook.ts";
import {
  bumpOf,
  checkNumber,
  type CodeVersions,
  codeVersion,
  lastNumber,
  suggestedNumber,
  unraisedVersion,
  whyFits,
} from "./numbers.ts";
import {
  type Past,
  productReleases,
  type Releases,
} from "./product-releases.ts";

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
      coming: {
        merged: Omit<Merged, "body">[];
        // The number suggested; none until the team prepares the release
        // (reading the page asks no kobold). The code's version when the
        // code says one ahead of the last release.
        next: string | null;
        // Why the number goes up the way it does; none when the kobold could
        // not tell (it suggests the next patch, and the page says so), or
        // when its reason does not fit the number (the code says another).
        why: string | null;
        // The version the code on the main branch says, when it is ahead of
        // the last release: the only number a release can take.
        declared: string | null;
        // The notes the kobold drafted, by language; none until the team
        // prepares the release, or when it drafted none (the notes then
        // list the pull requests).
        notes: ReleaseNotes | null;
      };
      past: Past[];
      // The number the release in the making raises the code's version to
      // (a pull request of its own, merged first); none otherwise.
      raising: string | null;
      // Whether the project runs its own release.after hook once a release
      // is made, and how the last one went (release-hook.ts); none yet.
      hook: boolean;
      after: AfterRelease | null;
    };

export const NO_REPOSITORY =
  "No GitHub repository is connected yet, and releases need one. Connect one in [Settings](/settings), under Where work is tracked.";

// What the Releases page shows: the coming release, the past ones and the
// release.after hook.
async function releasesView(
  one: ReturnType<typeof releasesFor>,
  judge: Judge,
  hook: ReleaseHook,
  raising: string | null,
): Promise<ReleasesView> {
  if ("problem" in one) return { connected: false, problem: one.problem };
  const { releases } = one;
  const [coming, past] = await Promise.all([
    comingRelease(releases, judge, false),
    releases.past(),
  ]);
  return {
    connected: true,
    repository: one.repository,
    last: coming.last,
    coming: {
      merged: coming.merged.map(({ body: _body, ...one }) => one),
      next: coming.next,
      why: coming.why,
      declared: coming.declared,
      notes: coming.notes,
    },
    past,
    raising,
    hook: hook.declared(),
    after: hook.shown(),
  };
}

export function releasesRoutes(options: Options): Record<string, Route> {
  const factory = join(options.project, FACTORY_FOLDER);
  const judge = new Judge(options.claude, options.project);
  const hook = new ReleaseHook({
    project: options.project,
    changed: options.changed,
  });
  const kept = keptVersions();
  // The number whose version pull request goes through now, told to the page.
  let raising: string | null = null;
  const tellRaising = (number: string | null) => {
    raising = number;
    options.changed("releases");
  };
  // `fresh`: the code's version read again, not the one read a moment ago.
  const found = (fresh: boolean) =>
    releasesFor(options, factory, (repository, releases) =>
      kept(repository, releases, fresh),
    );
  const releasesOf = (): Releases => {
    const one = found(true);
    if ("problem" in one) throw new Refused(one.problem);
    return one.releases;
  };
  return {
    "GET /api/releases": () => releasesView(found(false), judge, hook, raising),
    // Prepare the release: the kobold reads what was merged and suggests
    // the number, now and only now.
    "POST /api/releases/prepare": async () => {
      const coming = await comingRelease(releasesOf(), judge, true);
      if (coming.merged.length === 0)
        throw new Refused(nothingFor(coming.last));
      options.changed("releases");
      return {
        next: coming.next,
        why: coming.why,
        declared: coming.declared,
        notes: coming.notes,
      };
    },
    // Make it, and tell the page.
    "POST /api/releases": async (body) => {
      const number = await makeRelease(
        releasesOf(),
        judge,
        field(body, "number"),
        tellRaising,
      );
      options.changed("releases");
      hook.start(number);
      return { number };
    },
    // The release.after hook again, for the last release (after it failed).
    "POST /api/releases/after": async () => {
      const last = (await comingRelease(releasesOf(), judge, false)).last;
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

// Make the release with the number wanted, once it is checked: the notes
// the kobold drafted (asked now when the factory started again since
// Prepare), else the pull requests listed; the kobold's reason only when
// it fits the number released.
async function makeRelease(
  releases: Releases,
  judge: Judge,
  wanted: string,
  tellRaising: (number: string | null) => void,
): Promise<string> {
  const coming = await comingRelease(releases, judge, false);
  if (coming.merged.length === 0) throw new Refused(nothingFor(coming.last));
  const number = checkNumber(wanted, coming.last, coming.tags, coming.declared);
  const judged =
    coming.judged ??
    (await judge.judge(coming.last, coming.merged, coming.declared));
  const fits =
    judged !== null && whyFits(judged.act, bumpOf(number, coming.last));
  // The tag must carry the number: a code that still says the last
  // release's is raised first, and the tag goes on what that merged.
  const commit =
    coming.keeps === null
      ? undefined
      : await raiseVersion(releases, number, coming.keeps, tellRaising);
  await releases.make(
    number,
    fits ? judged.why : null,
    bodyOf(judged?.notes ?? listedNotes(coming.merged), coming.merged),
    commit,
  );
  return number;
}

// Raises the code's version to the number (releases.raise), the page told
// while it goes through. When that cannot be done, the release is refused
// and nothing is tagged.
async function raiseVersion(
  releases: Releases,
  number: string,
  was: string,
  tellRaising: (number: string | null) => void,
): Promise<string> {
  tellRaising(number);
  try {
    return await releases.raise(number);
  } catch (error) {
    const why = error instanceof Error ? error.message.trim() : "";
    const reason = why ? ` Raising it here did not work: ${why}` : "";
    throw new Refused(
      `The code still says ${was}. Raise CORE_VERSION to ${number} first.${reason}`,
    );
  } finally {
    tellRaising(null);
  }
}

function nothingFor(last: string | null): string {
  return last
    ? `Nothing was merged since ${last}, so there is nothing to release.`
    : "Nothing was merged yet, so there is nothing to release.";
}

// What the next release would hold, and the number suggested for it: the
// kobold is asked only when `ask` (the team prepares the release);
// otherwise only its answer already given is used, and without one there
// is no suggestion yet. The number is worked out here, from the last
// release and the version the code says, never taken from the kobold, and
// its reason is shown only when it fits that number.
async function comingRelease(releases: Releases, judge: Judge, ask: boolean) {
  const tags = await releases.tags();
  const last = lastNumber(tags);
  const [merged, said] = await Promise.all([
    releases.merged(last),
    releases.declared(),
  ]);
  const declared = codeVersion(said, last, tags);
  // What the code says when it keeps a version it did not raise since the
  // last release; none otherwise.
  const keeps = unraisedVersion(said, last);
  const asked = merged.length > 0 && ask;
  const judged = asked
    ? await judge.judge(last, merged, declared)
    : judge.known(last, merged);
  const prepared = asked || judged !== null;
  const next = prepared
    ? suggestedNumber(last, judged?.act ?? false, declared)
    : null;
  const fits =
    judged !== null && next !== null && whyFits(judged.act, bumpOf(next, last));
  return {
    tags,
    last,
    merged,
    declared,
    keeps,
    next,
    why: fits ? judged.why : null,
    notes: judged?.notes ?? null,
    judged,
  };
}

// How long the version the code says is kept for the page: reading it
// asks the code host for two files, and the page is read often (each time
// it opens, and after every change it is told of). Preparing and making a
// release always read it again.
const VERSIONS_KEPT_MS = 60_000;

type Kept = {
  repository: string;
  at: number;
  versions: Promise<CodeVersions>;
};

// The code's versions, kept a short while per repository.
function keptVersions() {
  let kept: Kept | null = null;
  return (repository: string, releases: Releases, fresh: boolean) =>
    (): Promise<CodeVersions> => {
      const at = Date.now();
      const before = kept;
      if (
        !fresh &&
        before?.repository === repository &&
        at - before.at < VERSIONS_KEPT_MS
      )
        return before.versions;
      const one: Kept = { repository, at, versions: releases.declared() };
      kept = one;
      // A read that failed is not kept.
      one.versions.catch(() => {
        if (kept === one) kept = null;
      });
      return one.versions;
    };
}

// The repository's releases on its code host, or why there are none; the
// version its code says, as `declared` gives it (kept a short while).
function releasesFor(
  options: Options,
  factory: string,
  declared: (
    repository: string,
    releases: Releases,
  ) => () => Promise<CodeVersions>,
): { repository: string; releases: Releases } | { problem: string } {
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
