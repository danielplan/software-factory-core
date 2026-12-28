// 0.16.12: the folders of a project's docs/ are named by topic (design/,
// features/, built/, guides/, decisions/, lessons/), as on the Docs page. The
// upgrade moves what is in the old ones and sets every link and path in the
// project; it does it whole or leaves the docs as they are, and says why.

import { moved, planned, stillByKind } from "../docs-by-topic/move.ts";
import { saidOf } from "../docs-by-topic/said.ts";
import type { Migrated } from "./migrations.ts";

export function docsMovedByTopic({ project }: { project: string }): Migrated {
  try {
    if (!stillByKind(project)) return { done: [], left: [] };
    const plan = planned(project);
    moved(project, plan);
    return saidOf(plan);
  } catch (error) {
    const why = error instanceof Error ? error.message : String(error);
    return {
      done: [],
      left: [
        `docs/ could not be moved into the folders named by topic (${why}). Once that is put right, run \`npx software-factory docs-by-topic\`.`,
      ],
    };
  }
}
