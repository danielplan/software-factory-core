// Releases: numbers and notes for each release of the products, written
// from what was merged since the last one. The release is made where the
// code lives, through the code host of the `code` slot; the repository is
// the one the board where work is tracked names.

import { defineExtension } from "@software-factory/core";

import type { Host, Served } from "../../plugs/extension.ts";
import { releasesExtension } from "./routes.ts";
import { releasesPlug } from "./support.ts";

export const extension = defineExtension({
  id: "releases",
  name: "Shipping",
  about: "Parcel keeps the next version ready to ship.",
  core: true,
  needs: ["factory"],
  // The release is made where the code lives; the repository is the one
  // the board where work is tracked names.
  slots: ["code", "tasks"],
  brings: { pages: ["releases"], kobolds: ["releaser"] },
  stages: [{ id: "release", name: "Release", after: ["done"] }],
});

export function serve(host: Host): Served {
  const releases = releasesExtension({
    project: host.project,
    boards: host.slots.tasks,
    hosts: host.slots.code,
    extensions: host.available.extensions,
    claude: host.claude,
    changed: host.changed,
  });
  return {
    routes: releases.routes,
    support: () => releasesPlug,
    start: releases.start,
    stop: releases.stop,
  };
}
