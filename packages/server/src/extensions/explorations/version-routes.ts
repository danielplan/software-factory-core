// A prototype's variants and versions, as buttons on its card: Choose this
// one on a variant (it becomes the prototype's baseline and the other
// variants go, as Doodle's keep_variant does), Go back to this version on
// its history, Explore from here on an earlier version, and the pictures
// of its versions. Doodle hears what was
// done with the team's next words.

import { existsSync } from "node:fs";
import { join } from "node:path";

import type { KobbleStore } from "@software-factory/core";

import { asked, field, text } from "../../asked.ts";
import { FileAnswer, type Route } from "../../http.ts";
import { Refused } from "../../refused.ts";
import { explorationOf } from "./actions.ts";
import { PICTURE_NAME, picturesFolder } from "./version-pictures.ts";
import { versionAt } from "./history.ts";
import { withStartsFrom } from "./explore-from.ts";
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
    const exploration = explorationOf(store(), field(body, "id"));
    const key = field(body, "key");
    const made = prototypeOf(store().board(exploration.id), key);
    if (!made) throw new Refused(`There is no prototype ${key} on the board.`);
    return { exploration, made };
  };
  return {
    ...exploreFromRoute(store, button, talks),
    "POST /api/kobble/explorations/choose-variant": button((body) => {
      const { exploration, made } = madeOf(body);
      const keep = field(body, "variant");
      const kept = made.variants?.find((one) => one.key === keep);
      if (!kept) throw new Refused(`${made.key} has no variant ${keep}.`);
      const dug = prototypes.deeper(exploration, made.key, keep, [], "person");
      talks.personDid(
        exploration.id,
        `chose variant ${keep} (“${kept.name}”) of prototype ${made.key} on the board: it is the baseline now and the other variants go (Tinker has it already; do not call keep_variant)`,
      );
      return { start: dug.start };
    }),
    "POST /api/kobble/explorations/go-back": button((body) => {
      const { exploration, made } = madeOf(body);
      const commit = field(body, "commit");
      const { number } = versionAt(made, commit);
      const start = prototypes.goBack(exploration, made.key, commit);
      talks.personDid(
        exploration.id,
        `went back to version ${String(number)} of prototype ${made.key} on its history: its code then is the current version again, on top of the later ones (nothing is lost)`,
      );
      return { start };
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

function exploreFromRoute(
  store: () => KobbleStore,
  button: Button,
  talks: ExplorationTalks,
): Record<string, Route> {
  return {
    // Explore from here: the next change starts from an earlier version
    // ("" for the current one again).
    "POST /api/kobble/explorations/explore-from": button((body) => {
      const exploration = explorationOf(store(), field(body, "id"));
      const key = field(body, "key");
      const picked = withStartsFrom(
        store().board(exploration.id),
        key,
        text(body, "commit"),
      );
      store().saveBoard(exploration.id, picked.board);
      talks.personDid(
        exploration.id,
        picked.number === null
          ? `chose to explore prototype ${key} from its current version again`
          : `chose to explore prototype ${key} from its version ${String(picked.number)}: the next change you ask Tinker for (change_prototype) starts from that version's code, and becomes a new version beside the current one`,
      );
      return { from: picked.number };
    }),
  };
}
