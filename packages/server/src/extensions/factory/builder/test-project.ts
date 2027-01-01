// The throwaway test project a check gets its test data in (`testProject` in
// product.json): a folder beside the card's copy, `<copy>-demo-<name>`, made
// for the check and removed after it, so that no check ends with something
// untried for want of a starting state. The product's setup commands run there
// through the check's `set_up_test_data` tool: the factory runs them itself,
// in that folder only and without a shell. A permission rule cannot do this
// (Claude Code cannot check `env -C`, and `cd` leaves its working folder), and
// its judge refused such commands now and then (#1002, #1297).

import { existsSync, readdirSync } from "node:fs";
import { rm } from "node:fs/promises";
import {
  basename,
  dirname,
  isAbsolute,
  join,
  relative,
  resolve,
} from "node:path";

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  type Available,
  FACTORY_FOLDER,
  loadFactory,
  run,
} from "@software-factory/core";
import { z } from "zod";

import type { Shell } from "../../../checks/shell.ts";
import { passedOver } from "../../../log/passed-over.ts";
import { toolAnswer } from "../../../mcp.ts";
import { Refused } from "../../../refused.ts";
import { stopLeftovers } from "./leftovers.ts";

export type TestProject = {
  product: string;
  folder: string;
  about: string;
  commands: string[];
  make?: { command: string; cwd: string };
};

// Tells a product's `make` and its start where the test project goes.
const SETTING = "FACTORY_TEST_PROJECT";

export function testProjectsOf(
  copy: string,
  available: Available,
): TestProject[] {
  const root = join(copy, FACTORY_FOLDER);
  const loaded = loadFactory(root, available);
  if ("problem" in loaded) return [];
  return loaded.products.flatMap((product) => {
    const declared = product.testProject;
    if (!declared) return [];
    const folder = `${copy}-demo-${declared.name}`;
    const filled = (text: string) =>
      text.replaceAll("{folder}", folder).replaceAll("{copy}", copy);
    const cwd = resolve(root, product.folder);
    return [
      {
        product: product.id,
        folder,
        about: filled(declared.about),
        commands: declared.commands,
        ...(declared.make ? { make: { command: declared.make, cwd } } : {}),
      },
    ];
  });
}

// What a product's start is told, so that it makes or uses the folder.
export const testProjectEnv = (
  projects: TestProject[],
  product: string,
): Record<string, string> =>
  Object.fromEntries(
    projects
      .filter((one) => one.product === product)
      .map((one) => [SETTING, one.folder]),
  );

// The folder and what was made beside it (`-copies`, `-portal`).
const madeFor = (folder: string): string[] => {
  const beside = dirname(folder);
  const name = basename(folder);
  if (!existsSync(beside)) return [];
  return readdirSync(beside)
    .filter((one) => one === name || one.startsWith(`${name}-`))
    .map((one) => join(beside, one));
};

export async function removeTestProjects(
  projects: TestProject[],
  onActivity: (line: string) => void,
): Promise<void> {
  for (const { folder } of projects) {
    for (const made of madeFor(folder)) {
      await stopLeftovers(made).catch(
        passedOver("A test project's programs could not be stopped"),
      );
      try {
        await rm(made, { recursive: true, force: true });
      } catch (error) {
        // The code only: the message holds whole paths.
        const why = (error as NodeJS.ErrnoException).code ?? "unknown error";
        onActivity(
          `Could not remove the test project ${basename(made)} (${why})`,
        );
      }
    }
  }
}

// Made afresh, each by its product's `make`; the ones that failed, by id,
// with what the command said last.
export async function makeTestProjects(
  projects: TestProject[],
  shell: Shell,
  onActivity: (line: string) => void,
): Promise<Map<string, string>> {
  const failed = new Map<string, string>();
  await removeTestProjects(projects, onActivity);
  for (const { product, folder, make } of projects) {
    if (!make) continue;
    onActivity(`Making the test project for ${product}`);
    const said = await shell(make.cwd, make.command, { [SETTING]: folder });
    if (said.ok) continue;
    onActivity(`The test project for ${product} could not be made`);
    failed.set(product, said.output.trim().split("\n").slice(-8).join("\n"));
  }
  return failed;
}

// What the check is told: where its test data goes and how a state is made.
export function testProjectSection(
  projects: TestProject[],
  failed: Map<string, string> = new Map(),
): string {
  if (projects.length === 0) return "";
  const lines = projects.map((one) => {
    const why = failed.get(one.product);
    const state = why
      ? `It could not be made:\n\n${why}`
      : `${one.about}${commandsLine(one)}`;
    return `- \`${one.folder}\` (${one.product}): ${state}`;
  });
  return `## Your test data

A throwaway test project is yours for this check, removed when it ends. Put the product into the state the card needs there, instead of leaving a line untried for want of it. Work there only, never in the owner's project.

${lines.join("\n")}

On the card's page say in one line what you started from, and what stood in for the real thing.`;
}

const quoted = (words: string[]) =>
  words.map((one) => "`" + one + "`").join(", ");

const commandsLine = ({ commands }: TestProject) =>
  commands.length === 0
    ? ""
    : `\n  Set it up with \`set_up_test_data\` (no shell needed): ${quoted(commands)}.`;

// A setup command that takes longer than this is given up.
const LONGEST_MS = 5 * 60_000;

const within = (folder: string, path: string) => {
  const from = relative(folder, path);
  return !from.startsWith("..") && !isAbsolute(from);
};

// Whether an argument names a file outside the card's copy and the test
// project: a command there could otherwise copy the owner's files in.
export function leaves(argument: string, copy: string, folder: string) {
  const value = argument.startsWith("-")
    ? argument.slice(argument.indexOf("=") + 1)
    : argument;
  if (value.startsWith("~") || /(^|[\\/])\.\.([\\/]|$)/.test(value))
    return true;
  return isAbsolute(value) && !within(copy, value) && !within(folder, value);
}

// What `npm run` tells its own processes would lead `npx` past the project.
const withoutNpm = () =>
  Object.fromEntries(
    Object.keys(process.env)
      .filter((name) => name.startsWith("npm_"))
      .map((name) => [name, undefined]),
  );

// Runs one of the product's setup commands in its test project; what to tell
// the check.
export async function setUpTestData(
  projects: TestProject[],
  copy: string,
  asked: { command: string; args: string[] },
  onActivity: (line: string) => void = () => undefined,
): Promise<string> {
  const project = projects.find((one) => one.commands.includes(asked.command));
  if (!project)
    throw new Refused(
      `Only these set test data up: ${projects.flatMap((one) => one.commands).join(", ")}.`,
    );
  const out = asked.args.find((one) => leaves(one, copy, project.folder));
  if (out !== undefined)
    throw new Refused(
      `\`${out}\` leads outside your copy and the test project. Keep files in your copy's factory/scratch/.`,
    );
  const [program = "", ...words] = asked.command.split(" ");
  onActivity(`Setting up test data: ${asked.command}`);
  let timer: NodeJS.Timeout | undefined;
  try {
    const said = await Promise.race([
      run(program, [...words, ...asked.args], {
        cwd: project.folder,
        env: withoutNpm(),
      }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error("It took more than five minutes."));
        }, LONGEST_MS);
      }),
    ]);
    return said.trim() || "Done.";
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    onActivity(`Setting up test data failed: ${asked.command}`);
    throw new Refused(why);
  } finally {
    clearTimeout(timer);
  }
}

export function settingUp(
  tools: McpServer,
  {
    copy,
    testProjects = [],
    onActivity,
  }: {
    copy: string;
    testProjects?: TestProject[];
    onActivity?: (line: string) => void;
  },
): void {
  const commands = testProjects.flatMap((one) => one.commands);
  if (commands.length === 0) return;
  tools.registerTool(
    "set_up_test_data",
    {
      description:
        "Runs one of the product's setup commands in your throwaway test project, to make the state a check starts from. No shell: give each argument on its own, without quotes. Files you name are in your copy or in the test project.",
      inputSchema: {
        command: z.enum(commands as [string, ...string[]]),
        args: z.array(z.string()).default([]),
      },
    },
    (args) =>
      toolAnswer(() => setUpTestData(testProjects, copy, args, onActivity)),
  );
}
