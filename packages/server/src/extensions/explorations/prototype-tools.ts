// The board tools with which Doodle builds, for one exploration: making a
// prototype, changing it, adding a variant, digging deeper, handing off, and
// trying one in Doodle's browser. Each says what it started; a bigger change
// is a moment for the Expert.

import type { BoardTools } from "./board-tools.ts";
import { triedWords } from "./doodle-browser.ts";
import type { ExpertInChat } from "./expert.ts";
import { CHANGE_WORDS, startedWords } from "./making-words.ts";
import type { Way } from "./deeper.ts";
import type { Makers } from "./makers.ts";

type PrototypeTools = Pick<
  BoardTools,
  "make" | "change" | "handOff" | "tryPrototype" | "deeper" | "another"
>;

export function prototypeTools(
  id: string,
  on: {
    makers: () => Makers;
    expert: ExpertInChat;
    // The board now, said after a prototype is started.
    look: () => string;
  },
): PrototypeTools {
  const { makers, expert } = on;
  return {
    make: (from, options, opens, start) => {
      const started = makers().make(id, from, options, opens, start);
      return `${makingWords(from, options)}; it is on the board now. ${startedWords(started.start, started.key)}\n\n${on.look()}`;
    },
    change: (prototype, change, bigger, variant) => {
      if (bigger) expert.biggerNext(id, prototype);
      const start = makers().change(id, prototype, change, variant);
      return CHANGE_WORDS[start](prototype);
    },
    handOff: ({ split }) => makers().handOff(id, split),
    tryPrototype: async (prototype, want) =>
      triedWords(await makers().address(id, prototype, want)),
    deeper: (prototype, keep, ways) => {
      expert.biggerNext(id, prototype);
      return makers().deeper(id, prototype, keep, ways);
    },
    another: (prototype, way) => {
      expert.biggerNext(id, prototype);
      const added = makers().another(id, prototype, way);
      return `Adding variant ${added.key} to prototype ${prototype}; the team switches between its variants on the board. ${startedWords(added.start, prototype)}`;
    },
  };
}

// What Doodle hears it started: a choice's options as variants, or one way.
function makingWords(from: string | Way, options: string[]): string {
  if (typeof from !== "string")
    return `Making the prototype of the one way “${from.name}”, without a choice`;
  const which =
    options.length > 0 ? `options ${options.join(", ")}` : "all its options";
  return `Making the prototype of ${from}, ${which} as variants the team switches between`;
}
