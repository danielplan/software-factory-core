// What Doodle's `prototype` tool does, for one exploration: the prototypes'
// start, variant and keep, each answering with where to build and what is
// next. A new prototype, and a bigger change, are a moment for the Expert
// once the turn is over (told.ts).

import { readyWords } from "./building.ts";
import type { ExpertInChat } from "./expert.ts";
import type { Makers } from "./makers.ts";
import type { PrototypeTool } from "./prototype-tool.ts";

export function prototypeTool(
  id: string,
  on: { makers: () => Makers; expert: ExpertInChat },
): PrototypeTool {
  const { makers, expert } = on;
  return {
    start: async (asked) => {
      // A new prototype is a first drawing: the Expert asks before it.
      if (asked.from) await expert.asks.gate(id, "drawing");
      if (asked.bigger && asked.prototype)
        expert.biggerNext(id, asked.prototype);
      const started = await makers().start(id, asked);
      return readyWords(started, started.branch);
    },
    variant: async (prototype, way) => {
      expert.biggerNext(id, prototype);
      const added = await makers().variant(id, prototype, way);
      return `Variant ${added.key} (“${way.name}”) added to prototype ${prototype}; build it in ${added.folder}, beside the others (which one shows is chosen by the page address, ?variant=${added.key}). The team switches between the variants on the board.`;
    },
    address: (prototype, address) => {
      const opens = makers().address(id, prototype, address);
      return `Prototype ${prototype} now opens at ${opens}.`;
    },
    moments: (prototype, asked) => {
      makers().moments(id, prototype, asked);
      const count = asked.moments?.length ?? 0;
      return [
        `Prototype ${prototype} now offers ${String(count)} states on its frame, one click each.`,
        "Build the way in to each, then use `check`: the factory opens every one in a fresh browser and gives you its pictures to compare with the names.",
        "One that does not open its moment is fixed, one that looks the same as another is taken out (set the states again without it).",
      ].join(" ");
    },
    check: (prototype) => makers().check(id, prototype),
    situation: async (prototype, situation) => {
      await makers().situation(id, prototype, situation);
      return `Prototype ${prototype} now shows the data set “${situation}”. Open its states again (check) to see them with it.`;
    },
    keep: async (prototype, keep) => {
      const kept = await makers().keep(id, prototype, keep);
      const gone =
        kept.gone.length > 0
          ? `take the code of variant ${kept.gone.join(", ")} and the variant switch out of ${kept.folder}, so only ${keep.toUpperCase()} is left, and change nothing else`
          : `nothing more to take out of ${kept.folder}`;
      return `Variant ${keep.toUpperCase()} is the baseline of prototype ${prototype}; the other variants are off the board. Now ${gone}.`;
    },
  };
}
