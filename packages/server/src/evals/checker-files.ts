import { appendFile, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Tool } from "@modelcontextprotocol/sdk/types.js";

export const RUN = "factory/runs/issue-1-check.md";
export const DRAWING =
  "factory/kobble/explorations/X-1/pictures/work-queue.svg";
export const SHOT = "factory/runs/issue-1-check.png";

export const fixtureFileTools: Tool[] = [
  {
    name: "fixture_read",
    description:
      "Read a skill guide, drawing, or run file stored in this fixture.",
    inputSchema: {
      type: "object",
      properties: { path: { type: "string" } },
      required: ["path"],
    },
  },
  {
    name: "fixture_result",
    description: "Append the feature check's Markdown Result to the run file.",
    inputSchema: {
      type: "object",
      properties: { markdown: { type: "string" } },
      required: ["markdown"],
    },
  },
];

export async function fixtureFileCall(
  directory: string,
  name: string,
  args: Record<string, unknown>,
) {
  if (name === "fixture_read" && readable(args.path)) {
    const data = await readFile(join(directory, args.path), "utf8").catch(
      () => null,
    );
    return data === null ? refused("No such fixture file.") : answer(data);
  }
  if (
    name === "fixture_result" &&
    typeof args.markdown === "string" &&
    args.markdown.length <= 20_000
  ) {
    await appendFile(join(directory, RUN), `\n\n${args.markdown}\n`);
    return answer("Result saved.");
  }
  return refused(
    "Use a fixture file path or a Markdown Result of at most 20,000 characters.",
  );
}

function readable(path: unknown): path is string {
  return (
    typeof path === "string" &&
    (path === RUN ||
      path === DRAWING ||
      /^\.claude\/skills\/(factory|check-feature)\/[\w-]+\.md$/.test(path))
  );
}

function answer(text: string) {
  return { content: [{ type: "text" as const, text }] };
}

function refused(text: string) {
  return { ...answer(text), isError: true };
}
