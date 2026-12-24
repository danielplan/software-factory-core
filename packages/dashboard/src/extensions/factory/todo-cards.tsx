// To do's own cards, dragged up and down within the column (the browser's
// own drag and drop; on a phone and with the keyboard, Build next in the
// opened card does it). A line shows where the card would land.

import { type DragEvent, useState } from "react";

import type { FactoryCard } from "@/api/schemas/factory";
import { cn } from "@/lib/utils";

import { Card } from "./board-card";
import { dropAfter, type MoveCard } from "./card-order";

type Target = { number: number; below: boolean };

export function TodoCards({
  cards,
  now,
  move,
}: Readonly<{
  cards: FactoryCard[];
  now: Record<number, string>;
  move: MoveCard;
}>) {
  const [dragged, setDragged] = useState<number | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const done = () => {
    setDragged(null);
    setTarget(null);
  };
  const over = (event: DragEvent<HTMLDivElement>, number: number) => {
    if (dragged === null) return;
    event.preventDefault();
    const box = event.currentTarget.getBoundingClientRect();
    const below = event.clientY > box.top + box.height / 2;
    setTarget({ number, below });
  };
  const drop = (event: DragEvent) => {
    event.preventDefault();
    if (dragged !== null && target) {
      const own = cards.map((card) => card.number);
      const after = dropAfter(own, dragged, target.number, target.below);
      if (after !== undefined) move(dragged, after);
    }
    done();
  };
  if (cards.length === 0) return null;
  // The whole list takes the drop, the space between and below the cards
  // too: the card lands where the line shows.
  return (
    <div
      className="flex grow flex-col gap-2"
      onDragOver={(event) => {
        if (dragged !== null) event.preventDefault();
      }}
      onDrop={drop}
    >
      {cards.map((card, at) => (
        <div
          key={card.number}
          draggable
          onDragStart={(event) => {
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", `#${String(card.number)}`);
            setDragged(card.number);
          }}
          onDragEnd={done}
          onDragOver={(event) => {
            over(event, card.number);
          }}
          className={cn(
            "relative grid flex-none cursor-grab",
            dragged === card.number && "opacity-50",
          )}
        >
          {target?.number === card.number && dragged !== card.number && (
            <span
              aria-hidden
              className={cn(
                "absolute inset-x-1 h-0.5 rounded-full bg-blue",
                target.below ? "-bottom-[5px]" : "-top-[5px]",
              )}
            />
          )}
          <Card card={card} at={at} now={now[card.number] ?? null} />
        </div>
      ))}
    </div>
  );
}
