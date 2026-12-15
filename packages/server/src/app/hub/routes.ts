// The hub's own routes: the list of projects and what the picker does with
// it (add a folder or a repository from a link, start, stop, take off the
// list). Everything else a page asks for goes to one project's factory.

import {
  addProject,
  adoptGeneralSettings,
  FACTORY_FOLDER,
  hasFactory,
  listProjects,
  modelSettings,
  languageSettings,
  type Project,
  projectFromLink,
  removeProject,
  setStopped,
  updateSettings,
  usageFolderSettings,
} from "@software-factory/core";
import { join } from "node:path";

import { field, optionalText } from "../../asked.ts";
import { runningSettings } from "../../extensions/explorations/running-settings.ts";
import type { Route } from "../../http.ts";
import { Refused } from "../../refused.ts";
import type { Fetcher } from "./fetch-repo.ts";
import { listFolders } from "./folders.ts";
import type { ProjectsHost } from "./projects-host.ts";

// The settings set once on this computer: a project's own old choice for
// one of them is taken over the first time the project is on the list.
const GENERAL = [
  modelSettings,
  languageSettings,
  updateSettings,
  usageFolderSettings,
  runningSettings,
];

export type HubRoutesOptions = {
  home: string;
  host: ProjectsHost;
  fetcher: Fetcher;
  // The project the command started in: the page opens it first.
  opening: () => string | null;
  // The hub's resume list, for a project that starts after it did.
  resume?: (id: string) => string[];
};

export function hubRoutes(options: HubRoutesOptions): {
  routes: Record<string, Route>;
  startAll: () => Promise<void>;
} {
  const { home, host } = options;
  const find = (id: string): Project => {
    const found = listProjects(home).find((one) => one.id === id);
    if (!found) throw new Refused("That project is not on the list.");
    return found;
  };
  const startProject = async (project: Project) => {
    const root = join(project.folder, FACTORY_FOLDER);
    if (hasFactory(root)) adoptGeneralSettings(GENERAL, root);
    await host.start(project, options.resume?.(project.id) ?? []);
  };
  const startAll = async () => {
    await Promise.all(
      listProjects(home)
        .filter((project) => project.stopped !== true)
        .map(startProject),
    );
  };
  const routes: Record<string, Route> = {
    "GET /api/projects": async () => ({
      projects: await Promise.all(
        listProjects(home).map((one) => host.view(one)),
      ),
      opening: options.opening(),
    }),
    "GET /api/projects/folders": (_body, url) =>
      listFolders(url.searchParams.get("path")),
    "POST /api/projects/add": async (body) => {
      const project = await added(options, body);
      await startProject(project);
      return { id: project.id };
    },
    "POST /api/projects/start": async (body) => {
      const project = find(field(body, "id"));
      setStopped(home, project.id, false);
      await startProject(project);
    },
    "POST /api/projects/stop": async (body) => {
      const project = find(field(body, "id"));
      setStopped(home, project.id, true);
      await host.stop(project.id);
    },
    "POST /api/projects/remove": async (body) => {
      const project = find(field(body, "id"));
      await host.stop(project.id);
      removeProject(home, project.id);
    },
  };
  return { routes, startAll };
}

// A folder, or a repository fetched from a link, put on the list.
async function added(
  options: Pick<HubRoutesOptions, "home" | "fetcher">,
  body: unknown,
): Promise<Project> {
  const link = optionalText(body, "link")?.trim();
  const folder = optionalText(body, "folder")?.trim();
  if (!link && !folder) throw new Refused("Say a folder or a link.");
  let where = folder ?? "";
  let name: string | undefined;
  if (link) {
    const found = projectFromLink(link, options.home);
    if (!found) throw new Refused("That is not a link to a GitHub repository.");
    await options.fetcher(found.url, found.folder);
    where = found.folder;
    name = found.name;
  }
  try {
    const project = addProject(options.home, where, name);
    setStopped(options.home, project.id, false);
    return project;
  } catch (error) {
    throw new Refused(error instanceof Error ? error.message : String(error));
  }
}
