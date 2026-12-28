// A hand-off's faces: while it is on its way, the one handing over gives a
// sheet, it flies along a dotted arc and Bolt catches it, again. Handed off,
// the sheet in the air still lands, the giver goes and Bolt has a check.
// Seen later, Bolt is simply there. Its movement is in motion.css; without
// motion both faces and the sheet stand still.

import { Check } from "lucide-react";
import { useState } from "react";

import { KoboldHead } from "@/components/kobold-face";
import { type KoboldId, memberOf } from "@/lib/kobolds";

import type { HandOffState } from "../../../../core/src/kobble/hand-off-state.ts";

const still = () =>
  globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches;

// flying: a sheet is in the air. landed: seen on its way, and it arrived.
// still: nothing to show of it.
function useFlight(state: HandOffState["state"]) {
  const sending = state === "sending";
  const done = state === "done" || state === "planned";
  const [flight, setFlight] = useState<"flying" | "landed" | "still">(
    sending ? "flying" : "still",
  );
  if (sending && flight !== "flying") setFlight("flying");
  // Not handed off, or a question first: the flight stops at once. Without
  // motion there is no last landing to wait for.
  else if (!sending && flight === "flying" && (!done || still()))
    setFlight(done ? "landed" : "still");
  // The sheet in the air has landed.
  const flown = () => {
    if (!sending) setFlight("landed");
  };
  return { flight, flown };
}

export function OnItsWay({
  state,
  from,
}: Readonly<{ state: HandOffState["state"]; from: KoboldId }>) {
  const { flight, flown } = useFlight(state);
  const flying = flight === "flying";
  const arrived = flight === "landed";
  const giver = memberOf(from);
  const bolt = memberOf("builder");
  let moving = "";
  if (flying) moving = "way-flying";
  else if (arrived) moving = "way-landed";
  return (
    <span
      aria-hidden
      data-faces={flying ? "flying" : "there"}
      className={`way flex flex-none items-center ${moving}`}
    >
      {(flying || arrived) && (
        <span className="way-from relative flex h-[34px] items-center">
          <span className="way-give">
            <KoboldHead size={30} hat={giver.hat} color={giver.color} />
          </span>
          <svg
            viewBox="0 0 52 34"
            width={52}
            height={34}
            className="overflow-visible"
          >
            <path
              d="M2 22 Q26 -4 50 20"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.5}
              strokeLinecap="round"
              strokeDasharray="0.1 5"
              className="text-faint"
            />
          </svg>
          {flying && (
            <span className="way-sheet" onAnimationIteration={flown}>
              <Sheet />
            </span>
          )}
        </span>
      )}
      <span className="way-bolt relative flex">
        <KoboldHead size={30} hat={bolt.hat} color={bolt.color} />
        {arrived && (
          <span className="way-check absolute -right-1.5 -bottom-1.5 grid size-3 place-items-center rounded-full bg-[#1f9a6e] text-white ring-2 ring-muted">
            <Check className="size-2" strokeWidth={4} />
          </span>
        )}
      </span>
    </span>
  );
}

function Sheet() {
  return (
    <svg viewBox="0 0 16 19" width={16} height={19}>
      <path
        d="M2.5 1 H10 L15 6 V16.5 Q15 18 13.5 18 H2.5 Q1 18 1 16.5 V2.5 Q1 1 2.5 1 Z"
        fill="#fff"
        stroke="#e9a23b"
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      <path
        d="M10 1 V6 H15"
        fill="#fdf4e6"
        stroke="#e9a23b"
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
      <path
        d="M4 9.5 H12 M4 12 H12 M4 14.5 H9"
        stroke="#e9a23b"
        strokeWidth={1.2}
        strokeLinecap="round"
      />
    </svg>
  );
}
