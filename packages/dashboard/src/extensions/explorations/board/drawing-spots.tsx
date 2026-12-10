// The open spots in a drawing: Doodle marks what is still the team's to say
// with a "?" ("? what he needs to trust it"). They show as small tinted
// chips; a tap starts a comment about that spot in the drawing's comment
// box (drawing-node.tsx), so the team answers right where it is open.

import { createContext, useContext } from "react";

// What a tap on an open spot does: the drawing's comment box starts with it.
export const SpotContext = createContext<(spot: string) => void>(() => {});

// An open spot: a "?" and the words after it, up to the end of the sentence.
const SPOT = /(\?\s*[^.;!?\n]+[.;!]?)/;

export function Spotted({ text }: Readonly<{ text: string }>) {
  const ask = useContext(SpotContext);
  const pieces = text.split(SPOT);
  return (
    <>
      {pieces.map((piece, at) => {
        if (!SPOT.test(piece)) return <span key={at}>{piece}</span>;
        const spot = piece.replace(/^\?\s*/, "").replace(/[.;!]$/, "");
        return (
          <button
            key={at}
            type="button"
            className="nodrag mx-0.5 inline rounded-[6px] bg-open px-1 py-px text-left font-medium text-open-foreground hover:brightness-95"
            onClick={() => {
              ask(spot);
            }}
          >
            ? {spot}
          </button>
        );
      })}
    </>
  );
}
