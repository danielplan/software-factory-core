import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Tool } from "@modelcontextprotocol/sdk/types.js";

export const DRAWING =
  "factory/kobble/explorations/X-1/pictures/work-queue.svg";
export const SHOT = "factory/runs/issue-1-check.png";

export const fixtureFileTools: Tool[] = [
  {
    name: "fixture_read",
    description: "Read a step's page or a drawing stored in this fixture.",
    inputSchema: {
      type: "object",
      properties: { path: { type: "string" } },
      required: ["path"],
    },
  },
];

export async function fixtureFileCall(
  directory: string,
  name: string,
  args: Record<string, unknown>,
) {
  const path = readable(directory, args.path);
  if (name !== "fixture_read" || !path)
    return refused("Use a fixture file path.");
  const data = await readFile(join(directory, path), "utf8").catch(() => null);
  return data === null ? refused("No such fixture file.") : answer(data);
}

// A step's page or the drawing, by its full path or the path in the fixture.
function readable(directory: string, asked: unknown): string | null {
  if (typeof asked !== "string") return null;
  const path = asked.startsWith(`${directory}/`)
    ? asked.slice(directory.length + 1)
    : asked;
  return path === DRAWING ||
    /^factory\/scratch\/guides\/try\/(?:docs\/)?[\w-]+\.md$/.test(path)
    ? path
    : null;
}

function answer(text: string) {
  return { content: [{ type: "text" as const, text }] };
}

function refused(text: string) {
  return { ...answer(text), isError: true };
}
