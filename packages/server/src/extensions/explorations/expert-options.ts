// The Expert's thoughts on a choice's options, before anything is picked:
// each under its option on the board (`expert`), what nobody named or a
// claim that does not hold. A choice already picked, an option that is not
// there, or a note on a thing that is no choice is left out; a new note on
// an option takes the old one's place.

import type { Board } from "@software-factory/core";

export type OptionNote = { choice: string; option: string; note: string };

// The board with the notes on, or null when none could go on.
export function withOptionNotes(
  board: Board,
  notes: readonly OptionNote[],
): Board | null {
  const things = board.things.map((thing) => {
    if (thing.kind !== "choice" || thing.chosen !== null) return thing;
    const options = thing.options.map((option) => {
      const note = notes.findLast(
        (one) => one.choice === thing.id && one.option === option.key,
      );
      return note ? { ...option, expert: note.note.trim() } : option;
    });
    const changed = options.some((one, at) => one !== thing.options[at]);
    return changed ? { ...thing, options } : thing;
  });
  const changed = things.some((one, at) => one !== board.things[at]);
  return changed ? { ...board, things } : null;
}
