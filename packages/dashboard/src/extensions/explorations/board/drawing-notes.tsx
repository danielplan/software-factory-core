// Doodle's notes on a sketch, on the board: the line and tag drawn into the
// frame from the page (core: drawing-notes.ts), Doodle's face in the card's
// bar that hides and shows them, and Doodle's words below the screen.

import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";

import { KoboldHead } from "@/components/kobold-face";
import { memberOf } from "@/lib/kobolds";
import { cn } from "@/lib/utils";

import {
  DOODLE_COLOR,
  DOODLE_FACE,
  drawNotes,
  type NoteDocument,
} from "../../../../../core/src/kobble/drawing-notes.ts";

// When each sketch's notes were first drawn: the line is drawn once when a
// sketch appears or changes, not again when the board is moved or resized.
const drawn = new Map<string, { html: string; at: number }>();

export function placeNotes(
  doc: Document,
  sketch: Readonly<{ id: string; html: string }>,
  hidden: boolean,
  t: TFunction,
) {
  const now = performance.now();
  const before = drawn.get(sketch.id);
  const first = before?.html === sketch.html ? before.at : now;
  drawn.set(sketch.id, { html: sketch.html, at: first });
  drawNotes(doc as unknown as NoteDocument, {
    words: {
      new: t("sketch.notes.new", { label: "{label}" }),
      open: t("sketch.notes.open", { label: "{label}" }),
    },
    elapsed: Math.round(now - first),
    hidden,
    color: DOODLE_COLOR,
    face: DOODLE_FACE,
  });
}

const doodle = memberOf("explorer");

function Face({ size }: Readonly<{ size: number }>) {
  return <KoboldHead size={size} hat={doodle.hat} color={doodle.color} />;
}

export function NotesToggle({
  hidden,
  toggle,
}: Readonly<{ hidden: boolean; toggle: () => void }>) {
  const t = useTranslation().t;
  const words = t(hidden ? "sketch.notes.show" : "sketch.notes.hide", {
    name: doodle.name,
  });
  return (
    // nokey: Space presses it, rather than starting to pan the board.
    <button
      type="button"
      aria-label={words}
      title={words}
      className={cn(
        "nodrag nokey tap-target relative grid size-6 place-items-center rounded-full transition-opacity duration-200 hover:bg-hover",
        hidden && "opacity-40 grayscale",
      )}
      onClick={toggle}
    >
      <Face size={20} />
    </button>
  );
}

// Doodle's words about a screen, set apart below it: a line drawn by hand in
// Doodle's colour, then the face and the words.
export function DoodleNote({ note }: Readonly<{ note: string }>) {
  return (
    <div className="grid gap-1">
      <svg
        aria-hidden
        viewBox="0 0 200 6"
        preserveAspectRatio="none"
        className="h-1.5 w-full"
      >
        <path
          d="M2 3.5 Q30 1.5 62 3 Q100 4.8 138 2.8 Q170 1.6 198 3.4"
          fill="none"
          stroke={doodle.color}
          strokeWidth={1.8}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <p className="m-0 flex items-start gap-1.5 text-[12px] leading-snug break-words">
        <Face size={18} />
        <span className="min-w-0">
          <span className="sr-only">{`${doodle.name}: `}</span>
          {note}
        </span>
      </p>
    </div>
  );
}
