// What this computer knows beside the board: the builds that ran here, and its
// phone simulator.

import { basename } from "node:path";

import type { Route } from "../../http.ts";
import type { Host } from "../../plugs/extension.ts";
import { readRuns, runsFileIn, runsView } from "./builder/build-runs.ts";
import { buildHistory } from "./builder/run-history.ts";
import { copiesFolder } from "./builder/work-for.ts";
import { thisComputersPhones } from "./phone/phones.ts";
import { phoneRoutes } from "./phone/routes.ts";

// What the page reads besides the board: the past builds, and this
// computer's phone simulators.
export function historyRoutes(host: Host): Record<string, Route> {
  const { project, factory, available } = host;
  const runs = () => readRuns(runsFileIn(copiesFolder(project)));
  return {
    "GET /api/kobble/factory/runs": () => runsView(runs()),
    "GET /api/kobble/factory/history": (_body, url) =>
      buildHistory(runs(), url.searchParams, new Date(), basename(project)),
    ...phoneRoutes(factory, available, thisComputersPhones()),
  };
}
