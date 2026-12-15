// What the page reads of the hub: the projects on this computer's list and
// the folders it can pick one from (server/src/app/hub/).

import { z } from "zod";

export const projectSchema = z.object({
  id: z.string(),
  name: z.string(),
  color: z.string(),
  folder: z.string(),
  running: z.boolean(),
  starting: z.boolean(),
  problem: z.string().nullable(),
  setup: z.boolean(),
  building: z.number(),
  signals: z.number(),
});

export const projectsSchema = z.object({
  projects: z.array(projectSchema),
  opening: z.string().nullable(),
});

export const foldersSchema = z.object({
  path: z.string(),
  parent: z.string().nullable(),
  name: z.string(),
  repository: z.boolean(),
  factory: z.boolean(),
  folders: z.array(
    z.object({
      name: z.string(),
      path: z.string(),
      repository: z.boolean(),
      factory: z.boolean(),
    }),
  ),
});

export type ProjectView = z.infer<typeof projectSchema>;
export type ProjectsView = z.infer<typeof projectsSchema>;
export type FoldersView = z.infer<typeof foldersSchema>;
