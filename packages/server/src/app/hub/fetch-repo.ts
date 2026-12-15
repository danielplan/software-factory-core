// Fetches a repository from a link into the folder Kobble keeps fetched
// projects in (git clone); one already fetched is used as it is.

import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

import { run } from "@software-factory/core";

import { Refused } from "../../refused.ts";

// Puts the repository at `url` in `folder`; the standard way is git clone,
// which uses the sign-in this computer has for GitHub (a private
// repository needs it).
export type Fetcher = (url: string, folder: string) => Promise<void>;

export const cloneWithGit: Fetcher = async (url, folder) => {
  if (existsSync(join(folder, ".git"))) return;
  mkdirSync(dirname(folder), { recursive: true });
  try {
    await run("git", ["clone", url, folder], {
      env: { GIT_TERMINAL_PROMPT: "0" },
    });
  } catch {
    throw new Refused(
      "Kobble could not fetch that repository. Check the link, and that this computer is signed in to GitHub for it (git can clone it).",
    );
  }
};
