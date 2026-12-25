// A running app's versions: Go back to an earlier one, and the pictures of
// its versions. Doodle hears what was done with the team's next words.

import { existsSync } from "node:fs";
import { join } from "node:path";

import type { KobbleStore } from "@software-factory/core";

import { asked, field } from "../../asked.ts";
import { FileAnswer, type Route } from "../../http.ts";
import { Refused } from "../../refused.ts";
import { changeable, explorationOf } from "./actions.ts";
import { PICTURE_NAME, picturesFolder } from "./version-pictures.ts";
import { versionAt } from "./history.ts";
import type { ExplorationPrototypes } from "./prototypes.ts";
import type { ExplorationTalks } from "./talks.ts";
import { prototypeOf } from "./versions.ts";

type Button = (act: (body: unknown) => unknown) => Route;

export function versionRoutes(
  store: () => KobbleStore,
  button: Button,
  on: {
    root: string;
    talks: ExplorationTalks;
    prototypes: ExplorationPrototypes;
  },
): Record<string, Route> {
  const { talks, prototypes } = on;
  const madeOf = (body: unknown) => {
    const exploration = changeable(store(), field(body, "id"));
    const key = field(body, "key");
    const made = prototypeOf(store().board(exploration.id), key);
    if (!made) throw new Refused(`There is no prototype ${key} on the board.`);
    return { exploration, made };
  };
  return {
    "POST /api/kobble/explorations/go-back": button(async (body) => {
      const { exploration, made } = madeOf(body);
      const commit = field(body, "commit");
      const { number } = versionAt(made, commit);
      await prototypes.goBack(exploration, made.key, commit);
      talks.personDid(
        exploration.id,
        `went back to version ${String(number)} of prototype ${made.key} on the board: its code then is the current version again (a commit on top, nothing lost in git); every change after it is gone from the card, like undo`,
      );
      return {};
    }),
    // A version's picture of a variant, taken on this computer.
    "GET /api/kobble/explorations/version-picture": (_body, url) => {
      const id = explorationOf(store(), asked(url, "id", "exploration")).id;
      const name = asked(url, "name", "picture");
      const file = join(picturesFolder(on.root, id), name);
      if (!PICTURE_NAME.test(name) || !existsSync(file))
        throw new Refused("There is no such picture.");
      return new FileAnswer(file, "image/png");
    },
  };
}
