// A prototype's ideas and versions, as buttons on its lane: Choose this one
// on an idea compared (it becomes the prototype's baseline and the others
// go, as Doodle's keep_variant does), Go back to an idea or to one of its
// changes, and the pictures of its versions. Doodle hears what was done
// with the team's next words. Show on your phone switches the phones that
// follow the board to a variant (phone-links.ts); Doodle need not hear it.

import { existsSync } from "node:fs";
import { join } from "node:path";

import type { KobbleStore } from "@software-factory/core";

import { asked, field } from "../../asked.ts";
import { FileAnswer, type Route } from "../../http.ts";
import { Refused } from "../../refused.ts";
import { explorationOf } from "./actions.ts";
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
    const exploration = explorationOf(store(), field(body, "id"));
    const key = field(body, "key");
    const made = prototypeOf(store().board(exploration.id), key);
    if (!made) throw new Refused(`There is no prototype ${key} on the board.`);
    return { exploration, made };
  };
  return {
    "POST /api/kobble/explorations/choose-variant": button((body) => {
      const { exploration, made } = madeOf(body);
      const keep = field(body, "variant");
      const kept = made.variants?.find((one) => one.key === keep);
      if (!kept) throw new Refused(`${made.key} has no variant ${keep}.`);
      prototypes.choose(exploration, made.key, keep, "person");
      talks.personDid(
        exploration.id,
        `chose variant ${keep} (“${kept.name}”) of prototype ${made.key} on the board: it is the baseline now and the other variants are off the board (do not call prototype keep); their code is still in the prototype's copy: take it out with your next change to it`,
      );
      return {};
    }),
    "POST /api/kobble/explorations/go-back": button(async (body) => {
      const { exploration, made } = madeOf(body);
      const commit = field(body, "commit");
      const { number } = versionAt(made, commit);
      await prototypes.goBack(exploration, made.key, commit);
      talks.personDid(
        exploration.id,
        `went back to version ${String(number)} of prototype ${made.key} on the board: its code then is the current version again (a commit on top, nothing lost in git); when it was an older idea, every idea after it is gone from the board, like undo`,
      );
      return {};
    }),
    "POST /api/kobble/explorations/phone-shows": button((body) => {
      const { exploration, made } = madeOf(body);
      const variant = field(body, "variant");
      if (!made.variants?.some((one) => one.key === variant))
        throw new Refused(`${made.key} has no variant ${variant}.`);
      prototypes.phones.show(exploration.id, made.key, variant);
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
