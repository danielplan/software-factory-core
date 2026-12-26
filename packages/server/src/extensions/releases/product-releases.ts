// A product's releases, through the code host (the `code` slot): the
// vX.Y.Z tags there are, the past releases with their notes in each
// language, the pull requests merged into the main branch since a tag,
// the version the code on the main branch says, raising it (a pull request
// of its own, merged), and making a release (a tag on a commit, the main
// branch's latest or the one that raised the version, and a release on it).
// Nothing is kept in the factory's files.

import { bodySections, type Language } from "@software-factory/core";

import { typeOf } from "../../cards/cards.ts";
import type { CodeHost, CodeReleases, ReleaseRun } from "../../code-host.ts";
import { Refused } from "../../refused.ts";
import type { Merged } from "./notes.ts";
import {
  type CodeVersions,
  numberOfTag,
  tagOf,
  VERSION_FILES,
  versionIn,
  withCoreVersion,
} from "./numbers.ts";

// How often, and how long apart, main is read after the version's pull
// request merged, until it says the new number.
const READS = 5;
const READ_EVERY_MS = 2000;

// The why of a release made here, kept in its notes where a page can read
// it back (a comment, so the code host does not show it).
const WHY = /^<!-- software-factory:why (".*") -->\n?/;

export type Past = {
  number: string;
  date: string;
  url: string;
  // The line saying why the number is the one it is, when it was made here.
  why: string | null;
  // Its notes (Markdown) by language: English always, the others when the
  // release has them.
  notes: Partial<Record<Language, string>>;
};

export type Releases = {
  tags: () => Promise<string[]>;
  past: () => Promise<Past[]>;
  // The main branch's latest commit; none when the host cannot say.
  head: () => Promise<string | null>;
  // What the release with this number started on the host, and running one
  // again.
  runs: (number: string) => Promise<ReleaseRun[]>;
  runAgain: (id: number) => Promise<void>;
  // Merged into the main branch after this release (all of them without).
  merged: (since: string | null) => Promise<Merged[]>;
  // The versions the code on the main branch says (codeVersion picks the
  // one that counts).
  declared: () => Promise<CodeVersions>;
  // Raises the code's version to the number through a pull request, merges
  // it and waits until main says it; the commit that merged it. Refused in
  // plain words when it cannot be done.
  raise: (number: string) => Promise<string>;
  // The release: its tag on the commit (main's latest without one).
  make: (
    number: string,
    why: string | null,
    body: string,
    commit?: string,
  ) => Promise<void>;
};

export function productReleases(
  code: CodeHost,
  pause: (ms: number) => Promise<void> = (ms) =>
    new Promise((resolve) => setTimeout(resolve, ms)),
): Releases {
  const host = code.releases;
  return {
    tags: () => host.tags("v"),
    past: async () => pastOf(await host.list()),
    head: async () => (await host.head?.()) ?? null,
    runs: async (number) => (await host.runs?.(tagOf(number))) ?? [],
    runAgain: async (id) => {
      if (!host.runAgain)
        throw new Refused(`${code.name} cannot run it again from here.`);
      await host.runAgain(id);
    },
    merged: async (since) =>
      (await host.mergedSince(since ? tagOf(since) : null)).map((one) => ({
        number: one.number,
        title: one.title,
        url: one.url,
        body: one.body,
        // The first type label: the pull request's own before its card's.
        type:
          one.labels
            .map((label) => typeOf([label]))
            .find((type) => type !== null) ?? null,
      })),
    declared: () => declaredOn(host),
    raise: (number) => raiseOn(code, number, pause),
    make: (number, why, body, commit) =>
      host.create({
        tag: tagOf(number),
        title: number,
        body:
          (why ? `<!-- software-factory:why ${whyJson(why)} -->\n` : "") + body,
        commit,
      }),
  };
}

// The pull request `Version x.y.z` that sets CORE_VERSION to the number, on a
// branch of its own, merged; main is read until it says the number (a host
// may take a moment to show a merge), and only then is the merge commit
// given, the one to tag.
async function raiseOn(
  code: CodeHost,
  number: string,
  pause: (ms: number) => Promise<void>,
): Promise<string> {
  const { branchWith } = code.releases;
  if (!branchWith || !code.merge)
    throw new Refused(`${code.name} cannot raise the version from here.`);
  const branch = `version-${number}`;
  const title = `Version ${number}`;
  await branchWith({
    branch,
    path: VERSION_FILES.core,
    message: title,
    edit: (text) => withCoreVersion(text, number),
  });
  const pull = await code.open({
    branch,
    base: await code.baseBranch(),
    title,
    body: `Raises CORE_VERSION to ${number}, the number of the release being made.`,
    draft: false,
  });
  const commit = await code.merge(pull.number);
  for (let read = 1; read <= READS; read++) {
    if ((await declaredOn(code.releases)).core === number) return commit;
    if (read < READS) await pause(READ_EVERY_MS);
  }
  throw new Refused(`${code.name} still shows the old version on main.`);
}

// The versions the files on the main branch say; none without a way to
// read them.
async function declaredOn(host: CodeReleases): Promise<CodeVersions> {
  const read = host.fileOnMain;
  if (!read) return { core: null, packageJson: null };
  const versionOf = async (path: string) => {
    const text = await read(path);
    return text ? versionIn(path, text) : null;
  };
  const [core, packageJson] = await Promise.all([
    versionOf(VERSION_FILES.core),
    versionOf(VERSION_FILES.packageJson),
  ]);
  return { core, packageJson };
}

// JSON that can sit inside an HTML comment.
const whyJson = (why: string) =>
  JSON.stringify(why).replaceAll(">", "\\u003e").replaceAll("<", "\\u003c");

// The published releases with a vX.Y.Z tag, newest first.
function pastOf(listed: Awaited<ReturnType<CodeReleases["list"]>>): Past[] {
  return listed.flatMap((release) => {
    const number = numberOfTag(release.tag);
    if (number === null || release.draft) return [];
    const marker = WHY.exec(release.body);
    return [
      {
        number,
        date: release.date,
        url: release.url,
        why: marker ? (JSON.parse(marker[1] ?? '""') as string) : null,
        notes: bodySections(release.body.replace(WHY, "")),
      },
    ];
  });
}
