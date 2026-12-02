// The reviewers around the table, at the top of the board: the UI expert,
// the tech expert, the product expert and, with Testing, the test user. Drag one onto a thing on
// the board to call it over (onto the empty board: the whole board); a
// click opens a small box to call it with a question, or nothing to ask.
// While one looks, its seat says so; a raised hand stays up until the team
// opens it.

import { Hand } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, messageOf, post } from "@/api/client";
import { KoboldHead } from "@/components/kobold-face";
import { cn } from "@/lib/utils";

import { CallBox } from "./call-box";
import { useReviewsPanel } from "./panel-state";
import { handUp, lastOf, SEATS, type SeatId } from "./who";

const DRAG_PX = 6;

type Drag = { seat: SeatId; x: number; y: number; moved: boolean };

// Calls a reviewer over (or sends the test user) to what is under the
// pointer; what did not work comes back as words.
export async function callOver(
  page: ExplorationPage,
  seat: SeatId,
  on: string | null,
  asked = "",
): Promise<void> {
  const id = page.exploration.id;
  if (seat === "test") {
    const made = page.board.things.find((one) => one.id === on);
    if (made?.kind !== "prototype") throw new Error("prototype");
    await post("/api/kobble/explorations/review/test", { id, key: made.key });
    return;
  }
  await post("/api/kobble/explorations/review/call", {
    id,
    by: seat,
    ...(on ? { on } : {}),
    ...(asked.trim() ? { asked: asked.trim() } : {}),
  });
}

// The thing on the board under the pointer: its id, or none over the empty
// board (a group's frame counts as empty).
function thingAt(x: number, y: number): string | null {
  const node = document
    .elementFromPoint(x, y)
    ?.closest<HTMLElement>(".react-flow__node");
  const id = node?.dataset.id ?? null;
  return id && !id.startsWith("group:") ? id : null;
}

// A seat dragged with the pointer: past a few pixels it is a drag, dropped
// on what is under the pointer; less, it is a click.
function useSeatDrag(on: {
  dropped: (seat: SeatId, thing: string | null) => void;
  clicked: (seat: SeatId) => void;
}) {
  const [drag, setDrag] = useState<Drag | null>(null);
  const start = useRef<Drag | null>(null);
  const onDown = (seat: SeatId) => (event: React.PointerEvent) => {
    start.current = { seat, x: event.clientX, y: event.clientY, moved: false };
    (event.target as Element).setPointerCapture(event.pointerId);
  };
  const onMove = (event: React.PointerEvent) => {
    const at = start.current;
    if (!at) return;
    const moved =
      at.moved ||
      Math.hypot(event.clientX - at.x, event.clientY - at.y) > DRAG_PX;
    start.current = { ...at, moved };
    if (moved)
      setDrag({ seat: at.seat, x: event.clientX, y: event.clientY, moved });
  };
  const onUp = (event: React.PointerEvent) => {
    const at = start.current;
    start.current = null;
    setDrag(null);
    if (!at) return;
    if (at.moved) on.dropped(at.seat, thingAt(event.clientX, event.clientY));
    else on.clicked(at.seat);
  };
  return { drag, onDown, onMove, onUp };
}

export function Bench({
  page,
  attached,
}: Readonly<{ page: ExplorationPage; attached: string[] }>) {
  const t = useTranslation().t;
  const panel = useReviewsPanel();
  const [box, setBox] = useState<SeatId | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const seats: SeatId[] = page.canTest
    ? ["test", "ui", "tech", "product"]
    : ["ui", "tech", "product"];
  const { drag, onDown, onMove, onUp } = useSeatDrag({
    // Dropped on a thing (or the empty board): called over to it.
    dropped: (seat, on) => {
      setProblem(null);
      callOver(page, seat, on).catch((error: unknown) => {
        setProblem(
          messageOf(error) === "prototype"
            ? t("explore.reviewers.testNeedsPrototype")
            : messageOf(error),
        );
      });
    },
    // Clicked: a hand up or a question opens; otherwise the call box.
    clicked: (seat) => {
      const last = seat === "test" ? null : lastOf(page, seat);
      if (last && (handUp(last) || last.status === "asking")) {
        panel.show(last.id);
        return;
      }
      setBox((now) => (now === seat ? null : seat));
    },
  });

  return (
    <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-2">
      <div className="flex items-end gap-1 rounded-2xl border border-border bg-card px-3 py-2 shadow-card">
        <span className="mr-1 self-center text-[11.5px] leading-tight text-muted-foreground">
          {t("explore.reviewers.table")}
        </span>
        {seats.map((seat) => (
          <Seat
            key={seat}
            seat={seat}
            page={page}
            dragging={drag?.seat === seat}
            onPointerDown={onDown(seat)}
            onPointerMove={onMove}
            onPointerUp={onUp}
          />
        ))}
      </div>
      {problem && <Problem words={problem} />}
      {box && (
        <CallBox
          page={page}
          seat={box}
          attached={attached}
          onCall={(on, asked) => {
            setBox(null);
            return callOver(page, box, on, asked);
          }}
          onClose={() => {
            setBox(null);
          }}
        />
      )}
      {drag && <Ghost drag={drag} />}
    </div>
  );
}

// The kobold following the pointer while it is dragged.
function Ghost({ drag }: Readonly<{ drag: Drag }>) {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 drop-shadow-lg"
      style={{ left: drag.x, top: drag.y }}
    >
      <KoboldHead
        size={44}
        hat={SEATS[drag.seat].hat}
        color={SEATS[drag.seat].color}
      />
    </div>
  );
}

function Problem({ words }: Readonly<{ words: string }>) {
  return (
    <p
      role="alert"
      className="max-w-72 rounded-xl bg-card px-3 py-2 text-[12.5px] text-destructive shadow-card"
    >
      {words}
    </p>
  );
}

function Seat({
  seat,
  page,
  dragging,
  ...handlers
}: Readonly<{
  seat: SeatId;
  page: ExplorationPage;
  dragging: boolean;
  onPointerDown: (event: React.PointerEvent) => void;
  onPointerMove: (event: React.PointerEvent) => void;
  onPointerUp: (event: React.PointerEvent) => void;
}>) {
  const t = useTranslation().t;
  const last = seat === "test" ? null : lastOf(page, seat);
  const looking = last?.status === "looking";
  const name = t(`explore.reviewers.name.${seat}`);
  return (
    <button
      type="button"
      title={
        looking && last.doing
          ? last.doing
          : t("explore.reviewers.dragHint", { name })
      }
      aria-label={t("explore.reviewers.callLabel", { name })}
      className={cn(
        "relative flex w-[66px] touch-none cursor-grab flex-col items-center rounded-xl px-1 py-0.5 select-none hover:bg-surface",
        dragging && "opacity-30",
        looking && "opacity-40",
      )}
      {...handlers}
    >
      <KoboldHead size={32} hat={SEATS[seat].hat} color={SEATS[seat].color} />
      <span className="mt-0.5 text-[10.5px] whitespace-nowrap text-muted-foreground">
        {name}
      </span>
      {handUp(last) && (
        <span className="absolute -top-1.5 -right-1 rounded-full border border-border bg-card p-0.5 text-[#c2410c] shadow-card">
          <Hand
            aria-label={t("explore.reviewers.handUp")}
            className="size-3.5"
          />
        </span>
      )}
      {last?.status === "asking" && (
        <span className="absolute -top-1.5 -right-1 grid size-[18px] place-items-center rounded-full bg-[#6d4ad8] text-[11px] font-bold text-white">
          ?
        </span>
      )}
    </button>
  );
}
