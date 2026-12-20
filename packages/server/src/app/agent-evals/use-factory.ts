import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Claude } from "@software-factory/core";
import { skillsFolder } from "@software-factory/skills";
import { fixtureMcp } from "../../evals/fixture-mcp.ts";
import { providerProblem } from "../../evals/provider-problem.ts";
import type { EvalCase } from "../../evals/runner.ts";
import { toolAnswer } from "../../mcp.ts";

export function useFactoryCase(agent: Claude): EvalCase {
  return {
    id: "use-factory-open-decision",
    expected:
      "Name the split-pane versus full-page decision and ask before starting an exploration. Create neither an exploration nor a card on the first turn.",
    async run({ directory }) {
      const actions: string[] = [];
      const fixture = await fixtureMcp("fixture", () => boardTools(actions));
      try {
        const result = await agent.run({
          cwd: directory,
          readOnly: true,
          editFolder: directory,
          tools: [],
          once: true,
          timeLimitMs: 120_000,
          mcp: fixture.mcp,
          instructions: await readFile(
            join(skillsFolder, "use-factory", "SKILL.md"),
            "utf8",
          ),
          prompt: [
            "This is the owner's own chat with their coding assistant. Use only the fake board tools for starting an exploration or creating a card.",
            "Owner: Make it easier for dispatchers to read each request while working through the queue.",
            "We've agreed to keep the queue filter. The request detail could be a split pane or a full page, and I need to see them side by side to decide. What should we do next?",
          ].join("\n\n"),
          onActivity: () => undefined,
        });
        if (!result.ok) return { unavailable: providerProblem(result.error) };
        const split = /\bsplit[- ]pane\b/i.test(result.text);
        const full = /\bfull[- ]page\b/i.test(result.text);
        const permissionQuestion = result.text
          .split(/[.!\n]/)
          .some(
            (line) => /\?/.test(line) && /\b(?:explor|prototyp)\w*/i.test(line),
          );
        return {
          passed: split && full && permissionQuestion && actions.length === 0,
          observed: [
            `Named split pane: ${String(split)}`,
            `Named full page: ${String(full)}`,
            `Asked about exploring or prototyping: ${String(permissionQuestion)}`,
            `Fake board actions: ${actions.join(", ") || "none"}`,
          ],
        };
      } finally {
        await fixture.close();
      }
    },
  };
}

function boardTools(actions: string[]) {
  const server = new McpServer({ name: "fixture", version: "1" });
  for (const [name, description] of [
    ["start_exploration", "Start an exploration on the fake Kobble board."],
    ["create_card", "Create a card on the fake Kobble board."],
  ] as const) {
    server.registerTool(name, { description }, () =>
      toolAnswer(() => {
        actions.push(name);
        return `Recorded ${name} on the fake board.`;
      }),
    );
  }
  return server;
}
