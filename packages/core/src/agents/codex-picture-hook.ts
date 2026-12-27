// Codex's side of the hook that holds a picture until it is saved
// (picture-hold.ts). Codex runs only hooks it was told to trust: the factory
// trusts its own, for this session alone, and no other. Without the trust the
// hook would be skipped in silence. A Codex that cannot do this works on
// without it, and the run's activity says so.

import { pictureHook, type RunOptions } from "./claude.ts";
import type { CodexAppServer } from "./codex-app-server.ts";

type Listed = {
  hooks?: {
    key: string;
    command?: string;
    source: string;
    currentHash: string;
  }[];
}[];

// The settings a thread is started with so that the hook runs.
export async function pictureHookTrust(
  server: CodexAppServer,
  options: RunOptions,
): Promise<Record<string, unknown>> {
  const command = pictureHook(options)?.command;
  if (!command) return {};
  const response = await server
    .request("hooks/list", { cwds: [options.cwd] })
    .catch(() => undefined);
  const listed = response?.result?.data as Listed | undefined;
  const hook = listed
    ?.flatMap((one) => one.hooks ?? [])
    .find((one) => one.source === "sessionFlags" && one.command === command);
  if (!hook) {
    options.onActivity(
      "This Codex cannot hold a picture until it is saved: update Codex",
    );
    return {};
  }
  return {
    "hooks.state": { [hook.key]: { trusted_hash: hook.currentHash } },
  };
}
