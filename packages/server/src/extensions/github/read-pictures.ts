// A card's pictures on GitHub, read for an agent. An attachment of a private
// repository has no address a command can open: GitHub's rendering of the
// issue's text holds a short-lived signed one, which needs no sign-in. A
// picture on a branch is read with git.

import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { run } from "@software-factory/core";

import type { Cards } from "../../cards/cards.ts";
import { blobOf } from "../../cards/pictures.ts";
import { answer, type Cli } from "../../github-cli.ts";

type Reading = {
  cli: Pick<Cli, "run">;
  repository: string;
  project: string;
  download?: (url: string) => Promise<Buffer | null>;
};

const FULL = "Accept: application/vnd.github.full+json";
const SOURCE = /<img\b[^>]*?\bsrc="([^"]+)"/g;
const ASSET = /\/assets\/([\w-]+)$/;

async function fetched(url: string): Promise<Buffer | null> {
  const got = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  return got.ok ? Buffer.from(await got.arrayBuffer()) : null;
}

// The pictures' addresses as GitHub renders the issue and its comments.
async function rendered(on: Reading, number: number): Promise<string[]> {
  const issue = `repos/${on.repository}/issues/${String(number)}`;
  const read = async (path: string) =>
    JSON.parse(answer(await on.cli.run(["api", path, "-H", FULL]))) as unknown;
  const texts = [
    await read(issue),
    ...((await read(`${issue}/comments`)) as unknown[]),
  ] as { body_html?: string }[];
  return texts.flatMap((one) =>
    [...(one.body_html ?? "").matchAll(SOURCE)].map(([, url = ""]) =>
      url.replaceAll("&amp;", "&"),
    ),
  );
}

async function fromBranch(
  project: string,
  { at, path }: { at: string; path: string },
): Promise<Buffer> {
  const git = ["-C", project];
  await run("git", [...git, "cat-file", "-e", `${at}:${path}`]).catch(() =>
    run("git", [...git, "fetch", "--quiet", "origin", at]),
  );
  const { stdout } = await promisify(execFile)(
    "git",
    [...git, "cat-file", "blob", `${at}:${path}`],
    { encoding: "buffer", maxBuffer: 20 * 1024 * 1024 },
  );
  return stdout;
}

export async function readGitHubPictures(
  on: Reading,
  number: number,
  targets: string[],
): Promise<(Buffer | null)[]> {
  const download = on.download ?? fetched;
  const attached = targets.some((target) => !blobOf(target));
  const addresses = attached ? await rendered(on, number).catch(() => []) : [];
  return await Promise.all(
    targets.map(async (target) => {
      try {
        const blob = blobOf(target);
        if (blob) return await fromBranch(on.project, blob);
        const id = ASSET.exec(target)?.[1];
        const signed = id && addresses.find((url) => url.includes(id));
        return await download(signed || target);
      } catch {
        return null;
      }
    }),
  );
}

// The board's way to read them; none without the project's folder.
export function picturesReader(
  cli: Cli,
  repository: string,
  project: string | undefined,
): Pick<Cards, "readPictures"> {
  if (!project) return {};
  return {
    readPictures: (number, targets) =>
      readGitHubPictures({ cli, repository, project }, number, targets),
  };
}
