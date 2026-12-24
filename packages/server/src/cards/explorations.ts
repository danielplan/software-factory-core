// The explorations a card was planned in, as folders an agent can read. The
// card names them by their path in the project, but a build's copy has only
// what is committed, so whoever starts the agent copies them into its scratch
// folder first.

import {
  cpSync,
  existsSync,
  lstatSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

import { FACTORY_FOLDER, KOBBLE_FOLDER } from "@software-factory/core";

import { inFactory } from "./pictures.ts";

// An exploration the card names, and the folder to read it in; none when
// it could not be had.
export type CardExploration = { id: string; folder: string | null };

const KEPT = `${FACTORY_FOLDER}/${KOBBLE_FOLDER}/explorations`;
// By its folder, or by the mark a hand-off leaves on the card.
const NAMED = new RegExp(
  `(?:${KEPT}/|factory:kobble exploration=)(X-\\d+)`,
  "g",
);

// The exploration's folder in a project; none when there is none, or a link
// leads out of the factory's folder.
function folderIn(project: string, id: string): string | null {
  const folder = join(project, KEPT, id);
  if (!existsSync(folder) || !statSync(folder).isDirectory()) return null;
  return inFactory(project, folder) ? folder : null;
}

// Copied afresh each time, so it is as the project has it now; none when it
// cannot be copied, which never stops the turn.
function copied(from: string, to: string): string | null {
  try {
    rmSync(to, { recursive: true, force: true });
    cpSync(realpathSync(from), to, {
      recursive: true,
      filter: (path) => !lstatSync(path).isSymbolicLink(),
    });
    // Ignored by itself, so no project's own ignore file can let the copy
    // into the card's commits.
    writeFileSync(join(dirname(to), ".gitignore"), "*\n");
    return to;
  } catch {
    return null;
  }
}

// The explorations the card's texts name: the project's copied into `into`,
// else the ones committed in the agent's copy.
export function cardExplorations(
  project: string,
  copy: string,
  texts: string[],
  into: string,
): CardExploration[] {
  const ids = new Set(
    texts.flatMap((text) => [...text.matchAll(NAMED)].map(([, id = ""]) => id)),
  );
  return [...ids].map((id) => {
    const owned = folderIn(project, id);
    const given = owned ? copied(owned, join(into, id)) : null;
    return { id, folder: given ?? folderIn(copy, id) };
  });
}

// Where they go in a folder an agent works in (git ignores the factory's
// scratch folder).
export function explorationFolder(folder: string): string {
  return join(folder, FACTORY_FOLDER, "scratch", "card-explorations");
}

// What an agent is told of them; nothing when the card names none.
export function explorationsSection(found: CardExploration[]): string {
  if (found.length === 0) return "";
  const lines = found.map((one) =>
    one.folder
      ? `- ${one.id}: \`${one.folder}\``
      : `- ${one.id}: could not be had on this computer. Go by the card's words, and say what you could not see.`,
  );
  return `## The card's explorations

The explorations this card was planned in (conversation.md, the board and pictures/). Read them in these folders, wherever the card or a guide says \`${KEPT}/<id>/\`. They are for reading only: never change them or add them to the card's commits.

${lines.join("\n")}`;
}
