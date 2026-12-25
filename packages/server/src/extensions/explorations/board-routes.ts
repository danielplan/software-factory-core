// What a person does on an exploration's board, as buttons: the acts of
// person-acts.ts (on the board and on its plan card), a picture, any other
// file (board-files.ts), and the things they add themselves
// (own-things.ts). Each is done, then the page is told.

import type { KobbleStore } from "@software-factory/core";

import { field } from "../../asked.ts";
import type { Route } from "../../http.ts";
import { addFile } from "./board-files.ts";
import { ownThings } from "./own-things.ts";
import { addPicture, personActs, planSavedOf } from "./person-acts.ts";
import { explorationOf } from "./actions.ts";
import { personWrotePlan } from "./talk-card.ts";
import type { ExplorationTalks } from "./talks.ts";
import type { PageReading } from "./web-pages.ts";

export function boardRoutes(
  store: () => KobbleStore,
  button: (act: (body: unknown) => unknown) => Route,
  talks: ExplorationTalks,
  // How a link's page is read, asked about frames and photographed (the
  // web and Playwright unless a test says).
  options: PageReading & { onChange: () => void },
): Record<string, Route> {
  const id = (body: unknown) => explorationOf(store(), field(body, "id")).id;
  return {
    "POST /api/kobble/explorations/board": button((body) => {
      personActs(store(), talks, id(body), body);
    }),
    // A person wrote in the plan: the kobold hears it with their next words.
    "POST /api/kobble/explorations/plan": button((body) => {
      const on = id(body);
      talks.personDid(on, personWrotePlan(store(), on, planSavedOf(body)));
    }),
    "POST /api/kobble/explorations/picture": button((body) => ({
      thing: addPicture(store(), talks, id(body), body),
    })),
    "POST /api/kobble/explorations/file": button((body) => ({
      thing: addFile(store(), talks, id(body), body),
    })),
    // A note, a link, a stroke on a card: what a person adds themselves.
    "POST /api/kobble/explorations/mine": button((body) =>
      ownThings({ ...options, store: store(), talks }, id(body), body),
    ),
  };
}
