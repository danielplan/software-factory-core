import { execFile } from "node:child_process";
import { promisify } from "node:util";

import {
  AGENTS,
  type Claude,
  type Codex,
  type CodexModel,
} from "@software-factory/core";

const exec = promisify(execFile);

export async function aiModelCatalog(
  codex?: Claude & Partial<Pick<Codex, "models" | "status">>,
) {
  const [claudeSignedIn, codexStatus, codexModels] = await Promise.all([
    claudeSignIn(),
    codex?.status?.().catch(() => ({ signedIn: false, account: null })) ??
      Promise.resolve({ signedIn: false, account: null }),
    codex?.models?.().catch(() => [] as CodexModel[]) ??
      Promise.resolve([] as CodexModel[]),
  ]);
  return {
    agents: AGENTS,
    providers: [
      {
        id: "claude" as const,
        name: "Claude Code",
        signedIn: claudeSignedIn,
        models: [
          {
            id: "opus",
            name: "Opus",
            description: "Most careful",
            recommended: false,
          },
          {
            id: "sonnet",
            name: "Sonnet",
            description: "Fast and capable",
            recommended: true,
          },
          {
            id: "haiku",
            name: "Haiku",
            description: "Fastest for small tasks",
            recommended: false,
          },
        ],
      },
      {
        id: "codex" as const,
        name: "Codex",
        signedIn: codexStatus.signedIn,
        models: codexModels.map(({ id, name, description, recommended }) => ({
          id,
          name,
          description,
          recommended,
        })),
      },
    ],
  };
}

async function claudeSignIn(): Promise<boolean | null> {
  try {
    const { stdout } = await exec(process.env.CLAUDE_PATH ?? "claude", [
      "auth",
      "status",
      "--json",
    ]);
    const status = JSON.parse(stdout) as { loggedIn?: unknown };
    return status.loggedIn === true;
  } catch {
    return null;
  }
}
