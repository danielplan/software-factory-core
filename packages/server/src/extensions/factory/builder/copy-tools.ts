import { realpathSync } from "node:fs";

import type { Shell } from "./checks.ts";
import { shellWithin } from "./shell.ts";

const timeLimit = 3 * 60_000;
const readyQuery =
  "gortex query symbol --index . --limit 1 --format json __factory_readiness__";

type Repository = { path: string; name: string };
type ReadyTools = { ok: true; guide: string } | { ok: false; problem: string };

const noTools: ReadyTools = { ok: true, guide: "" };
const failure = (problem: string): ReadyTools => ({
  ok: false,
  problem: "Gortex is required for this factory, but " + problem,
});

function repositories(output: string): Repository[] {
  try {
    const rows: unknown = JSON.parse(output);
    if (!Array.isArray(rows)) return [];
    return (rows as unknown[]).filter(isRepository);
  } catch {
    return [];
  }
}

function isRepository(row: unknown): row is Repository {
  return (
    typeof row === "object" &&
    row !== null &&
    "path" in row &&
    typeof row.path === "string" &&
    "name" in row &&
    typeof row.name === "string"
  );
}

function samePath(a: string, b: string): boolean {
  try {
    return realpathSync(a) === realpathSync(b);
  } catch {
    return a === b;
  }
}

// When the project's checkout is registered, its lanes use the same tool.
// An explicit host setting also covers a project whose first setup failed.
// Registration is done only for factory-owned copies.
export async function prepareCopyTools(
  project: string,
  copy: string,
  report: (line: string) => void,
  shell: Shell = shellWithin(timeLimit),
  required = process.env.FACTORY_GORTEX === "1",
): Promise<ReadyTools> {
  const available = await shell(copy, "gortex repos --json");
  if (!available.ok)
    return required
      ? failure("the repository list could not be read.")
      : noTools;
  const known = repositories(available.output);
  if (!required && !known.some((repo) => samePath(repo.path, project)))
    return noTools;
  let lane = known.find((repo) => samePath(repo.path, copy));
  if (!lane) {
    report("Preparing Gortex for this build copy");
    const tracked = await shell(copy, "gortex track . --as-worktree");
    const listed = await shell(copy, "gortex repos --json");
    lane = repositories(listed.output).find((repo) =>
      samePath(repo.path, copy),
    );
    if (!lane)
      return failure(
        tracked.ok
          ? "registration did not include this build copy."
          : "this build copy could not be registered.",
      );
  }
  const probe = await shell(copy, readyQuery);
  if (!probe.ok && !(await shell(copy, readyQuery)).ok)
    return failure("the graph query failed twice in this build copy.");
  return {
    ok: true,
    guide: [
      "## Repository tools",
      "Gortex was checked in your working copy. For MCP symbol queries use the repository identifier repo: " +
        JSON.stringify(lane.name) +
        ". If MCP scoping fails, run gortex query symbol --index . <symbol> from your working copy.",
      "Use the actual worktree path for source queries. If a run file is absent, reconstruct it from the approved card and branch.",
    ].join("\n\n"),
  };
}
