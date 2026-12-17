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
