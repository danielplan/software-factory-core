// The private notes Claude Code kept for the project's folder and its copies,
// looked through once on each computer: an agent carries what is still true
// and about the project into the shared memory or the lessons. The old notes
// are only read.

import { randomUUID } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join, relative, sep } from "node:path";

import { type Claude, DOCS_FOLDER } from "@software-factory/core";
import { guidesFolder } from "@software-factory/skills";

import { inLanguage } from "../language.ts";
import { writingMemory } from "./agents.ts";
import { CARRIED, hasMemory, MEMORY_PATH, textOf } from "./files.ts";
import { note, saveState, stateOf } from "./state.ts";

const LESSONS = `${DOCS_FOLDER}/lessons`;
const MOST_CHARS = 60_000;
const TIME_LIMIT_MS = 15 * 60_000;

// The folder Claude Code keeps a working folder's notes under is named after
// it, with every other sign a dash.
const slugOf = (folder: string): string =>
  folder.replaceAll(/[^A-Za-z0-9]/g, "-");

const claudeHome = (): string =>
  process.env.CLAUDE_CONFIG_DIR ?? join(homedir(), ".claude");

export type PrivateNote = { from: string; text: string };

// Claude Code says what kind a note is in its first lines.
const aboutAPerson = (note: string): boolean =>
  note.split("\n").some((line) => line.trim() === "type: user");

// The notes of the project and of the copies Kobble made beside it, without
// the index of them and without those about a person.
export function privateNotes(
  project: string,
  home: string = claudeHome(),
): PrivateNote[] {
  const root = join(home, "projects");
  if (!existsSync(root)) return [];
  const own = slugOf(project);
  const ours = readdirSync(root).filter(
    (name) =>
      name === own ||
      name.startsWith(`${own}-factory-copies-`) ||
      name.startsWith(`${own}-prototypes-`),
  );
  return ours.flatMap((name) => {
    const folder = join(root, name, "memory");
    if (!existsSync(folder)) return [];
    return readdirSync(folder)
      .filter((file) => file.endsWith(".md") && file !== "MEMORY.md")
      .map((file) => ({
        from: `${name}/${file}`,
        text: readFileSync(join(folder, file), "utf8"),
      }))
      .filter((one) => !aboutAPerson(one.text));
  });
}

function pagesIn(project: string): Map<string, string> {
  const folder = join(project, LESSONS);
  if (!existsSync(folder)) return new Map();
  return new Map(
    readdirSync(folder, { recursive: true, withFileTypes: true })
      .filter((one) => one.isFile() && one.name.endsWith(".md"))
      .map((one) => {
        const file = join(one.parentPath, one.name);
        return [
          relative(project, file).split(sep).join("/"),
          readFileSync(file, "utf8"),
        ];
      }),
  );
}

// The notes, and the lines an upgrade carried over word for word; "" when
// there is neither.
function promptOf(project: string, notes: PrivateNote[]): string {
  let text = "";
  for (const one of notes) {
    const next = `\n\n### ${one.from}\n\n${one.text.trim()}`;
    if (text.length + next.length > MOST_CHARS) break;
    text += next;
  }
  const path = `${MEMORY_PATH}/${CARRIED}`;
  const carried = textOf(project, path)?.trim();
  return [
    ...(text ? [`The private notes:${text}`] : []),
    ...(carried ? [`Lines carried over, in ${path}:\n\n${carried}`] : []),
  ].join("\n\n");
}

// Once per computer; an agent that fails is asked again next time.
export async function lookThroughNotes(
  claude: Claude,
  project: string,
  home?: string,
): Promise<void> {
  if (!hasMemory(project) || stateOf(project).lookedThrough) return;
  const prompt = promptOf(project, privateNotes(project, home));
  let said = "nothing";
  let lessons: string[] = [];
  if (prompt) {
    const before = pagesIn(project);
    const rights = writingMemory(project, {
      readOnly: true,
      tools: ["Read", "Grep", "Glob"],
      writable: [join(project, LESSONS)],
    });
    const result = await claude.run({
      agent: "sorter",
      cwd: project,
      prompt,
      // Its last line is read in the chat.
      instructions: inLanguage(
        readFileSync(join(guidesFolder, "private-notes.md"), "utf8"),
      ),
      ...rights,
      deny: ["Read(**/.env*)"],
      session: { id: randomUUID(), resume: false },
      once: true,
      timeLimitMs: TIME_LIMIT_MS,
      onActivity: () => {},
    });
    if (!result.ok) return;
    said = result.text.trim().split("\n").at(-1)?.trim() ?? "nothing";
    lessons = [...pagesIn(project)]
      .filter(([path, text]) => before.get(path) !== text)
      .map(([path]) => path);
  }
  const state = stateOf(project);
  state.lookedThrough = true;
  state.lessons = [...new Set([...state.lessons, ...lessons])];
  if (said.toLowerCase().replaceAll(/[`.]/g, "") !== "nothing")
    note(state, "private notes", { kind: "carried", words: said });
  saveState(project, state);
}
