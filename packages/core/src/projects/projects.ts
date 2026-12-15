// The list of projects Kobble serves, kept on this computer outside any
// repository (projects.json in Kobble's home folder): each project's name,
// folder and colour. A project is a repository with its own factory; Kobble
// serves several of them at once and keeps each one's records in its own
// folder. Repos fetched from a link are kept in one standard folder here.

import {
  existsSync,
  mkdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { basename, join, resolve } from "node:path";

import { z } from "zod";

import { COMPANY_FILE, readCompany } from "../company/company.ts";
import { FACTORY_FOLDER } from "../setup/factory-folder.ts";
import { kobbleHome } from "./home.ts";

// Where fetched repositories are kept, inside Kobble's home folder.
export const FETCHED_FOLDER = "projects";

// The colours a project's tile takes, in turn.
export const PROJECT_COLORS = [
  "indigo",
  "emerald",
  "amber",
  "rose",
  "sky",
  "violet",
  "teal",
  "orange",
];

export const projectSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]*$/),
  name: z.string().min(1),
  folder: z.string().min(1),
  color: z.string().min(1),
  // Stopped from the page: it stays stopped when Kobble starts again.
  stopped: z.boolean().optional(),
});
export type Project = z.infer<typeof projectSchema>;

const fileSchema = z.object({ projects: z.array(projectSchema) });

export function projectsFile(home: string = kobbleHome()): string {
  return join(home, "projects.json");
}

// The projects, in the order they were added; none when the file is not
// there or cannot be read.
export function listProjects(home: string = kobbleHome()): Project[] {
  try {
    const read = fileSchema.safeParse(
      JSON.parse(readFileSync(projectsFile(home), "utf8")),
    );
    return read.success ? read.data.projects : [];
  } catch {
    return [];
  }
}

function keep(home: string, projects: Project[]): void {
  mkdirSync(home, { recursive: true });
  writeFileSync(
    projectsFile(home),
    `${JSON.stringify({ projects }, null, 2)}\n`,
  );
}

// A project's name from its company file; the folder's name without one.
function nameOf(folder: string): string {
  const read = readCompany(join(folder, FACTORY_FOLDER, COMPANY_FILE));
  return "company" in read ? read.company.name : basename(folder);
}

function slug(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .split("-")
    .filter(Boolean)
    .join("-");
  return base || "project";
}

// Puts the folder on the list (once: a folder already there comes back as
// it is). Refused when there is no such folder.
export function addProject(
  home: string,
  folder: string,
  name?: string,
): Project {
  const where = resolve(folder);
  if (!existsSync(where) || !statSync(where).isDirectory())
    throw new Error(`There is no folder at ${where}.`);
  const projects = listProjects(home);
  const known = projects.find((one) => one.folder === where);
  if (known) return known;
  const shown = name?.trim() || nameOf(where);
  const base = slug(shown);
  const taken = new Set(projects.map((one) => one.id));
  let id = base;
  let n = 2;
  while (taken.has(id)) {
    id = `${base}-${String(n)}`;
    n += 1;
  }
  const project: Project = {
    id,
    name: shown,
    folder: where,
    color: PROJECT_COLORS[projects.length % PROJECT_COLORS.length] ?? "indigo",
  };
  keep(home, [...projects, project]);
  return project;
}

export function renameProject(home: string, id: string, name: string): void {
  const shown = name.trim();
  if (!shown) return;
  keep(
    home,
    listProjects(home).map((one) =>
      one.id === id ? { ...one, name: shown } : one,
    ),
  );
}

// Whether the project starts with Kobble (a stopped one waits to be started).
export function setStopped(home: string, id: string, stopped: boolean): void {
  keep(
    home,
    listProjects(home).map((one) =>
      one.id === id ? withStopped(one, stopped) : one,
    ),
  );
}

function withStopped(project: Project, stopped: boolean): Project {
  const { id, name, folder, color } = project;
  return stopped
    ? { id, name, folder, color, stopped }
    : { id, name, folder, color };
}

// Takes the project off the list; its folder stays as it is.
export function removeProject(home: string, id: string): void {
  keep(
    home,
    listProjects(home).filter((one) => one.id !== id),
  );
}

const GITHUB_LINK =
  /^(?:https?:\/\/(?:www\.)?github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/#?].*)?$/;

// A GitHub link (its page, its clone address) says which repository to
// fetch and where Kobble keeps it; null when it is no GitHub repository.
export function projectFromLink(
  link: string,
  home: string = kobbleHome(),
): { url: string; folder: string; name: string } | null {
  const found = GITHUB_LINK.exec(link.trim());
  const owner = found?.[1];
  const repo = found?.[2];
  if (!owner || !repo) return null;
  return {
    url: `https://github.com/${owner}/${repo}.git`,
    folder: join(home, FETCHED_FOLDER, `${owner}-${repo}`),
    name: repo,
  };
}
