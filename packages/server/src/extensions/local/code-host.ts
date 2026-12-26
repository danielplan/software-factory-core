// This computer as the code host: the factory's home (home.ts) holds the
// branches, a merge request (one record in the records store, requests/3.json)
// stands where a pull request would be, and merging one merges its branch
// into main in the home and closes its card. Releases are not made here:
// they are published on GitHub.

import {
  type KobbleStore,
  type LocalRequest,
  run,
} from "@software-factory/core";

import { branchOf } from "../../cards/cards.ts";
import type {
  CodeHost,
  CodeReleases,
  PullRequest,
  PullRequests,
} from "../../code-host.ts";
import { Refused } from "../../refused.ts";
import { LocalCards, said } from "./cards.ts";
import {
  clashes,
  homeBranch,
  homeProblem,
  mergeBranch,
  revertMerge,
  tagsOf,
} from "./home.ts";

export const LOCAL_ROUTES = "/api/add-ons/local";

export const requestUrl = (number: number) =>
  `${LOCAL_ROUTES}/request?number=${String(number)}`;

// Why releases are not made for a factory on this computer.
export const NO_RELEASES =
  "Releases are published on GitHub, and this factory keeps its code on this computer only. Connect GitHub to make releases.";

export type LocalPullRequests = PullRequests & {
  merge: (number: number) => Promise<string>;
  // Takes a merged one back on the base branch.
  revert: (number: number) => Promise<void>;
};

export function localCodeHost(
  home: string,
  store: () => KobbleStore,
): CodeHost & LocalPullRequests {
  const requests = localPullRequests(home, store);
  return {
    ...requests,
    releases: localReleases(home),
    name: "This computer",
    originProblem: (folder) => homeProblem(folder, home),
    // The route's `branch` is any revision git reads: a commit id too.
    fileLink: (commit, path) =>
      `${LOCAL_ROUTES}/file?branch=${encodeURIComponent(commit)}&path=${encodeURIComponent(path)}`,
  };
}

function localPullRequests(
  home: string,
  store: () => KobbleStore,
): LocalPullRequests {
  const all = () => store().all("requests");
  const get = (number: number) => {
    const found = store().get("requests", String(number));
    if (!found)
      throw new Refused(`There is no merge request #${String(number)}.`);
    return found;
  };
  const put = (request: LocalRequest) => store().put("requests", request);
  const shown = (request: LocalRequest) => shownIn(home, request);
  return {
    baseBranch: () => homeBranch(home),
    find: async (branch) => {
      // The newest for the branch: an open one before a merged or closed one.
      const mine = all()
        .filter((one) => one.branch === branch)
        .sort((a, b) => b.number - a.number);
      const found = mine.find((one) => one.state === "OPEN") ?? mine[0];
      return found ? await shown(found) : null;
    },
    open: async (opening) => {
      const number = Number(store().nextId("requests"));
      const made = put({
        id: String(number),
        number,
        branch: opening.branch,
        base: opening.base,
        title: opening.title,
        body: opening.body,
        draft: opening.draft,
        state: "OPEN",
        comments: [],
        at: new Date().toISOString(),
      });
      return await shown(made);
    },
    update: async (number, body, draft) => {
      await Promise.resolve();
      const request = get(number);
      put({ ...request, body: body ?? request.body, draft });
    },
    comment: async (number, text) => {
      await Promise.resolve();
      const request = get(number);
      put({ ...request, comments: [...request.comments, said(text)] });
    },
    said: async (number) => {
      await Promise.resolve();
      return get(number).comments.map((one) => ({
        ...one,
        where: "pull request" as const,
      }));
    },
    ...mergeAndRevert(home, store, get, put),
    together: mergedTogether(store, get, put),
  };
}

// Merging a request into main in the home (and closing its card), and
// taking a merged one back.
function mergeAndRevert(
  home: string,
  store: () => KobbleStore,
  get: (number: number) => LocalRequest,
  put: (request: LocalRequest) => LocalRequest,
): Pick<LocalPullRequests, "merge" | "revert"> {
  return {
    merge: async (number) => {
      const request = get(number);
      if (request.state !== "OPEN")
        throw new Refused(`Merge request #${String(number)} is not open.`);
      const merge = await mergeBranch(
        home,
        request.base,
        request.branch,
        `Merge #${String(number)}: ${request.title}`,
      );
      put({ ...request, state: "MERGED", draft: false, merge });
      const card = cardOfBranch(request.branch);
      if (card !== null) new LocalCards(store).close(card);
      return merge;
    },
    revert: async (number) => {
      const request = get(number);
      if (request.state !== "MERGED" || !request.merge)
        throw new Refused(`Merge request #${String(number)} is not merged.`);
      if (request.revert)
        throw new Refused(
          `Merge request #${String(number)} was taken back already.`,
        );
      const revert = await revertMerge(
        home,
        request.base,
        request.merge,
        `Take back #${String(number)}: ${request.title}`,
      );
      put({ ...request, revert });
    },
  };
}

// A group tested together: main moves to it (refused when main moved
// meanwhile, as it is then no descendant of main), and each request counts as
// merged by its own merge commit, so one can still be taken back by itself.
function mergedTogether(
  store: () => KobbleStore,
  get: (number: number) => LocalRequest,
  put: (request: LocalRequest) => LocalRequest,
): NonNullable<CodeHost["together"]> {
  return {
    possible: () => Promise.resolve(true),
    merge: async ({ folder, base, head, requests }) => {
      await run("git", [
        "-C",
        folder,
        "push",
        "--quiet",
        "--no-verify",
        "origin",
        `${head}:refs/heads/${base}`,
      ]);
      for (const one of requests) {
        const request = get(one.number);
        put({ ...request, state: "MERGED", draft: false, merge: one.commit });
        const card = cardOfBranch(request.branch);
        if (card !== null) new LocalCards(store).close(card);
      }
    },
  };
}

// A merge request as the factory sees a pull request: open ones say
// whether they clash with main.
async function shownIn(
  home: string,
  request: LocalRequest,
): Promise<PullRequest> {
  return {
    number: request.number,
    url: requestUrl(request.number),
    state: request.state,
    draft: request.draft,
    conflicting:
      request.state === "OPEN" &&
      (await clashes(home, request.base, request.branch)),
  };
}

function localReleases(home: string): CodeReleases {
  return {
    tags: (start) => tagsOf(home, start),
    list: () => Promise.resolve([]),
    mergedSince: () => Promise.resolve([]),
    create: () => Promise.reject(new Refused(NO_RELEASES)),
  };
}

// The card a branch was built for (factory/issue-12), or null.
function cardOfBranch(branch: string): number | null {
  const number = /^factory\/issue-(\d+)$/.exec(branch)?.[1];
  return number && branchOf(Number(number)) === branch ? Number(number) : null;
}
