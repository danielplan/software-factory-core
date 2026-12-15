// Publishes the core's version as a release projects install from this
// repository: node scripts/publish-release.mjs [--push]
//
// Builds it (build-release.mjs) into a working copy detached at the release
// branch (.release/, made for the run and removed after), commits it as
// "Release <version>" and tags it release-<version>; with --push, pushes it
// to the branch and pushes the tag. Kobble's own factory runs it as its
// release.after hook (factory/factory.json) once Release is pressed, with
// FACTORY_VERSION the GitHub release's number, which the code's CORE_VERSION
// must be too. A project then pins
// github:<owner>/software-factory-core#release-<version>.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

import {
  githubReleases,
  keptNotes,
  notesProblems,
  packageNotes,
  publishedNotes,
  versionProblem,
} from "./kobble-notes.mjs";

const here = resolve(import.meta.dirname, "..");
const copy = join(here, ".release");
const push = process.argv.includes("--push");
const version = /CORE_VERSION = "([^"]+)"/.exec(
  readFileSync(join(here, "packages/core/src/version.ts"), "utf8"),
)?.[1];
if (!version)
  throw new Error("No CORE_VERSION in packages/core/src/version.ts");
const tag = `release-${version}`;

// The hook says which GitHub release this is for (FACTORY_VERSION): the
// tag's code must say that number.
const wrong = versionProblem(version, process.env.FACTORY_VERSION);
if (wrong.length > 0) throw new Error(wrong.join("\n"));

// The notes of the release come first: no release without them, made on
// Kobble's Releases page as the GitHub release v<version>, in every
// language.
const missing = notesProblems(
  packageNotes(keptNotes(here), publishedNotes(githubReleases())).releases,
  version,
);
if (missing.length > 0)
  throw new Error(
    `The notes of ${version} are not ready (docs/how-to/make-a-release.md):\n${missing.join("\n")}`,
  );

const git = (args, cwd = here) =>
  execFileSync("git", args, { cwd, encoding: "utf8" }).trim();
const has = (args) => {
  try {
    git(args);
    return true;
  } catch {
    return false;
  }
};

if (has(["rev-parse", "--verify", "--quiet", `refs/tags/${tag}`]))
  throw new Error(
    `${tag} is there already, so ${version} was published before. Raise CORE_VERSION in a pull request and make the release on the commit that has it (docs/how-to/make-a-release.md).`,
  );

// A working copy of its own, detached at the release branch as origin has
// it, removed again at the end: no branch is checked out, so the release
// can be published from any copy of the repository (the factory's
// release.after hook runs it in one), whatever other copy holds `release`.
git(["fetch", "--quiet", "origin"]);
const onOrigin = has([
  "rev-parse",
  "--verify",
  "--quiet",
  "refs/remotes/origin/release",
]);
if (existsSync(copy)) git(["worktree", "remove", "--force", copy]);
git([
  "worktree",
  "add",
  "--quiet",
  "--detach",
  copy,
  ...(onOrigin ? ["origin/release"] : []),
]);
try {
  if (!onOrigin) {
    git(["checkout", "--quiet", "--orphan", "release-new"], copy);
    git(["rm", "-rf", "--quiet", "."], copy);
  }
  execFileSync("node", [join(here, "scripts", "build-release.mjs"), copy], {
    cwd: here,
    stdio: "inherit",
  });
  // The bundled packages are in node_modules on purpose.
  git(["add", "-A", "-f", "."], copy);
  git(["commit", "--quiet", "-m", `Release ${version}`], copy);
  git(["tag", "-a", tag, "-m", `Release ${version}`], copy);
  // By their full names: a branch called like the tag (the pull request that
  // raised the version, say) would make a short name ambiguous.
  if (push) {
    git(["push", "--quiet", "origin", "HEAD:refs/heads/release"], copy);
    git(
      ["push", "--quiet", "origin", `refs/tags/${tag}:refs/tags/${tag}`],
      copy,
    );
  }
} finally {
  git(["worktree", "remove", "--force", copy]);
}
process.stdout.write(
  `Released ${version} as ${tag}${push ? ", pushed" : " (not pushed: --push)"}.\n`,
);
