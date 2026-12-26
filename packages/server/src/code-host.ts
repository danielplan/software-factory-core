// Where a factory's branches, pull requests and releases go: the code host.
// It comes from the extension that fills the `code` slot (where the code
// lives), so the builder, the card panel, Resolve, Releases and the notes
// of Kobble's own releases never name a host. GitHub is the
// one host on the internet today; "This computer" keeps the code in a
// repository beside the project instead (extensions/local/). Another one
// (GitLab) comes as an add-on that fills the slot and gives its own
// CodeHost. Beyond the factory's own repository, a host may offer its
// issues, its sign-in, its live events and links git and people follow:
// the core reaches them only here (decision 0032), never a host's own tools.

import type { IncomingHttpHeaders } from "node:http";
import { join } from "node:path";

import {
  type Extension,
  readCompany,
  RELEASE_SOURCE,
  slotsOf,
} from "@software-factory/core";

import { isTrial, trialHost } from "./feedback/trial-board.ts";

export type PullRequest = {
  number: number;
  url: string;
  state: "OPEN" | "MERGED" | "CLOSED";
  draft: boolean;
  // GitHub says it clashes with the main branch (unknown counts as no).
  conflicting?: boolean;
};

// Something said on a card or on its pull request.
export type Message = {
  author: string;
  body: string;
  at: string;
  where: "card" | "pull request";
};

export type Opening = {
  branch: string;
  base: string;
  title: string;
  body: string;
  draft: boolean;
  // Labels for it, which the repository has already.
  labels?: string[];
};

export type PullRequests = {
  baseBranch: () => Promise<string>;
  find: (branch: string) => Promise<PullRequest | null>;
  open: (opening: Opening) => Promise<PullRequest>;
  // A new description, and ready for review or back to a draft.
  // A new description (none: the description stays as it is) and whether
  // it is a draft.
  update: (
    number: number,
    body: string | null,
    draft: boolean,
  ) => Promise<void>;
  comment: (number: number, text: string) => Promise<void>;
  said: (number: number) => Promise<Message[]>;
  // Merges the pull request into the main branch; the commit that brought
  // it in. A host without it cannot merge by itself.
  merge?: (number: number) => Promise<string>;
};

// A release on the code host: a tag and the notes on it.
export type HostRelease = {
  tag: string;
  // When it was published (an ISO time); empty for a draft.
  date: string;
  url: string;
  body: string;
  draft: boolean;
};

// A pull request merged into the main branch.
export type MergedRequest = {
  number: number;
  title: string;
  url: string;
  body: string;
  // Its own labels, then those of the card its branch was built for.
  labels: string[];
};

// One run of the project's own CI that a release started, which rolls it
// out.
export type ReleaseRun = {
  id: number;
  // The workflow's own name.
  name: string;
  state: "running" | "done" | "failed";
  // Where it is shown.
  url: string;
  // The lines that say why it failed; none otherwise, or when they cannot
  // be read.
  said: string | null;
  // Whether this sign-in may run it again.
  again: boolean;
};

export type CodeReleases = {
  // The repository's tags that start with these letters ("v").
  tags: (start: string) => Promise<string[]>;
  // Its releases, newest first, drafts too.
  list: () => Promise<HostRelease[]>;
  // The main branch's latest commit. A host without it cannot say whether
  // main moved since the next release was packed, so only what was merged
  // tells.
  head?: () => Promise<string>;
  // What a release with this tag started on the host. A host without runs
  // of its own has none.
  runs?: (tag: string) => Promise<ReleaseRun[]>;
  // A failed run, run again.
  runAgain?: (id: number) => Promise<void>;
  // The pull requests merged into the main branch after this tag, oldest
  // first; all of them without a tag.
  mergedSince: (tag: string | null) => Promise<MergedRequest[]>;
  // A file's text on the main branch; null when it is not there or cannot
  // be read. A host without it gives no version from the code, and the
  // next number follows the tags alone.
  fileOnMain?: (path: string) => Promise<string | null>;
  // A new branch from the main branch's latest commit (one left by an
  // earlier try is made again) with one file changed: `edit` gets the file's
  // text there and gives the new text. A host without it cannot raise a
  // version for a release.
  branchWith?: (change: {
    branch: string;
    path: string;
    message: string;
    edit: (text: string) => string;
  }) => Promise<void>;
  // A release: the tag on the commit (the main branch's latest without
  // one), and the notes on it.
  create: (release: {
    tag: string;
    title: string;
    body: string;
    commit?: string;
  }) => Promise<void>;
};

export type CodeHost = PullRequests & {
  releases: CodeReleases;
  // Its name, in plain words: "GitHub".
  name: string;
  // Why the copy's origin is not this host's repository, so its branch would
  // never reach it; null when it is.
  originProblem: (folder: string) => Promise<string | null>;
  // A file as it was in a commit (its full id), as a link; a picture is
  // shown as it is. A commit, never a branch: the branch is deleted once its
  // pull request is merged, and the link must go on opening.
  fileLink: (commit: string, path: string) => string;
  // Who is signed in to the host on this computer; null when nobody is.
  // A host without a sign-in has none.
  signedIn?: () => Promise<string | null>;
  // Whether anybody can read the repository; a host that cannot say has
  // none, and the project counts as public.
  isPublic?: () => Promise<boolean>;
  // The repository's address git reads from without a sign-in.
  cloneUrl?: string;
  // The repository's changes between two releases (their versions), as a
  // link.
  compareLink?: (from: string, to: string) => string;
  // The repository's issues: the public feedback board is the core's own.
  issues?: HostIssues;
  // The host's events as they happen, so the board is read at once (and
  // on a timer meanwhile); a host without them is read on the timer.
  live?: (wanted: LiveWanted) => LiveEvents;
};

// An issue on the host, in the core's words.
export type HostIssue = {
  number: number;
  title: string;
  body: string;
  open: boolean;
  labels: string[];
  // When it was opened, as an ISO time.
  at: string;
  url: string;
  // Who opened it (their name on the host).
  by: string;
  // Its 👍.
  thumbs: number;
};

export type HostIssues = {
  // Where people see them.
  url: string;
  // The issues (never pull requests) whose text has this, newest first;
  // null when they cannot be read (nobody signed in, no connection).
  search: (text: string) => Promise<HostIssue[] | null>;
  // A new issue, opened with the person's own sign-in; refused in plain
  // words when the host does not take it.
  open: (issue: {
    title: string;
    body: string;
    labels: string[];
  }) => Promise<HostIssue>;
  // A 👍 on one there.
  thumb: (number: number) => Promise<void>;
};

// Where the host sends its events (the factory's address for them), and
// what the factory does when they start and stop coming.
export type LiveWanted = {
  url: string;
  // They come; `moves`: card moves come too, so the board is read less.
  onLive: (moves: boolean) => void;
  onLost: () => void;
};

export type LiveView = {
  live: boolean;
  moves: boolean;
  problem: string | null;
};

export type LiveEvents = {
  start: () => Promise<void>;
  stop: () => void;
  view: () => LiveView;
  // An event sent to the factory: null when it is not this host's (its
  // signature does not match), else whether it is about the board.
  take: (headers: IncomingHttpHeaders, body: string) => boolean | null;
};

// Where the factory takes a host's live events (under its /api).
export const LIVE_PATH = "/api/code-host/events";

// A host's CodeHost for one repository ("owner/name" on GitHub), for the
// factory in this folder (a host on this computer keeps its records there).
export type CodeHostOf = (repository: string, factory: string) => CodeHost;

// The code hosts, by the extension that fills the `code` slot with one.
export type CodeHosts = Readonly<Record<string, CodeHostOf>>;

// The code host of the extension in the factory's `code` slot, or why there
// is none to push to.
export function codeHostFor(
  root: string,
  extensions: Extension[],
  hosts: Readonly<Record<string, CodeHostOf>>,
  repository: string,
): CodeHost | { problem: string } {
  const read = readCompany(join(root, "factory.json"));
  if ("problem" in read) return read;
  const inUse = slotsOf(extensions, read.company).find(
    (slot) => slot.slot === "code",
  )?.inUse;
  if (!inUse) return { problem: "Nothing says where the code lives yet." };
  const host = hosts[inUse];
  if (!host)
    return {
      problem: `The code lives with ${inUse}, where the builder cannot push yet.`,
    };
  return host(repository, root);
}

// Kobble's own home: the repository its releases come from, on the code
// host its release source names ("<host>:<repository>"), whatever host the
// factory's own code is on. Its issues are the public feedback board, its
// address is where updates are read. None when no such host is there. A
// Kobble that runs only to be tried gets a made-up board there
// (feedback/trial-board.ts).
export function kobbleHome(
  hosts: CodeHosts,
  factory: string,
  source: string = RELEASE_SOURCE,
): { repository: string; host: CodeHost } | null {
  const at = source.indexOf(":");
  const repository = source.slice(at + 1);
  const host = at > 0 ? hosts[source.slice(0, at)] : undefined;
  if (!host) return null;
  const real = host(repository, factory);
  return { repository, host: isTrial() ? trialHost(real, factory) : real };
}
