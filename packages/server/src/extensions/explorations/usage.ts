// What the usage log needs from the pages, when the company switched it on:
// Open, with a picture of the prototype, and each address of the running app
// the team opens, with its picture.

import type { KobbleStore } from "@software-factory/core";

import { field } from "../../asked.ts";
import type { Route } from "../../http.ts";
import { Refused } from "../../refused.ts";
import type { ExplorationPrototypes } from "./prototypes.ts";
import type { servedExplorations } from "./routes.ts";
import type { UsageLog } from "../../kobble/usage-log.ts";
import {
  type Photograph,
  pictureOfPrototype,
} from "../../kobble/usage-pictures.ts";
import { explorationOf } from "./actions.ts";
import { prototypeOf } from "./versions.ts";

// Open, and, with the usage log on, a picture of the prototype once it runs.
export function withPicture(
  explorations: {
    routes: Record<string, Route>;
    prototypes: ExplorationPrototypes;
  },
  usage: () => UsageLog | null,
): Route {
  const { prototypes } = explorations;
  const open = explorations.routes["POST /api/kobble/explorations/open"];
  return async (body, url) => {
    if (!open) throw new Refused("There is nothing to open.");
    const answer = await open(body, url);
    const log = usage();
    const asked = body as { id?: unknown; key?: unknown } | null;
    if (log && typeof asked?.id === "string" && typeof asked.key === "string") {
      const { id, key } = asked as { id: string; key: string };
      void pictureOfPrototype({
        usage: log,
        exploration: id,
        key,
        address: () => prototypes.address(id, key),
      });
    }
    return answer;
  };
}

// An address of the running app picked by name. The address is the card's
// own, never what the page sends.
export function openedAddress(
  prototypes: Pick<ExplorationPrototypes, "runs">,
  store: () => KobbleStore,
  usage: () => UsageLog | null,
  photograph?: Photograph,
): Route {
  return (body) => {
    const log = usage();
    if (!log) return {};
    const id = explorationOf(store(), field(body, "id")).id;
    const key = field(body, "key");
    const name = field(body, "name");
    const moment = prototypeOf(store().board(id), key)?.moments?.find(
      (one) => one.name === name,
    );
    if (!moment) return {};
    const opened = {
      event: "address-opened",
      key,
      name,
      opens: moment.opens,
    };
    const running = prototypes.runs(id).find((run) => run.version === key)?.url;
    if (running)
      void pictureOfPrototype({
        usage: log,
        exploration: id,
        key,
        opened,
        address: () => Promise.resolve(new URL(moment.opens, running).href),
        ...(photograph ? { photograph } : {}),
      });
    else log.write(id, [opened]);
    return {};
  };
}

// The explorations' routes, Test among them, and what the log needs.
export function explorationRoutes(
  explorations: ReturnType<typeof servedExplorations>,
  store: () => KobbleStore,
  usage: () => UsageLog | null,
): Record<string, Route> {
  return {
    ...explorations.routes,
    "POST /api/kobble/explorations/open": withPicture(explorations, usage),
    "POST /api/kobble/explorations/opened-address": openedAddress(
      explorations.prototypes,
      store,
      usage,
    ),
    "POST /api/kobble/explorations/test": explorations.testRoute,
  };
}
