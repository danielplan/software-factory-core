// The running app on a board (decision 0985): one card with a copy of the
// code, in which Doodle builds. What it can show are addresses in the
// running app, each with a plain name (addresses.ts); there are no lanes and
// no variants.

import { type Board, runsApp } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { linkedFromAll, withThing } from "./board-things.ts";
import { freeKey, prototypeBranch } from "./versions.ts";

export type AppAsked = {
  title: string;
  // What the card says of it, under the frame.
  about?: string;
  // The page it opens on.
  opens?: string;
  // The things on the board it is built from: an arrow from each.
  basedOn?: readonly string[];
};

export function appCard(
  board: Board,
  exploration: string,
  asked: AppAsked,
): { board: Board; key: string } {
  const ongoing = board.things.find(
    (one) => one.kind === "card" && runsApp(one),
  );
  if (ongoing)
    throw new Refused(
      `This exploration runs the app on the card ${ongoing.id} already: build on it (run_app, start, with that card).`,
    );
  const key = freeKey(board, "A");
  const id = `card-${key.toLowerCase()}`;
  const title = asked.title.trim();
  const made = withThing(board, {
    id,
    kind: "card",
    agreed: false,
    place: null,
    by: "kobold",
    title,
    versions: [
      {
        title,
        content: asked.about?.trim() ?? "",
        format: "md",
        at: new Date().toISOString(),
        by: "kobold",
      },
    ],
    shown: 0,
    key,
    branch: prototypeBranch(exploration, key),
    tests: [],
    ...(asked.opens ? { opens: asked.opens } : {}),
  });
  return { board: linkedFromAll(made, asked.basedOn, id), key };
}
