// PROTOTYPE (made-up data): what Sprocket did, shown as cards in the chat.
// ?variant=A key actions as cards · B every action as a small card ·
// C one "What I did" summary card. ?state=empty shows plain text only.
import { Check, CirclePause, Flag, MoveRight, Undo2 } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";

export type Did = {
  kind: "signal" | "pause" | "move" | "ask";
  title: string;
  detail: string;
};

export const demoDid: Did[] = [
  { kind: "signal", title: "Signal #212 made", detail: "“Export button is hidden on small screens” · Bug" },
  { kind: "pause", title: "Card 87 paused", detail: "Builder stopped · Checkout redesign" },
  { kind: "move", title: "Card 91 moved to To do", detail: "From Waiting · Dark mode" },
  { kind: "ask", title: "Doodle asked to explore", detail: "“Weekly digest email”" },
];

const params = () => new URLSearchParams(window.location.search);
export const demoVariant = () => params().get("variant") ?? "A";
export const demoOn = () => params().has("variant") || params().has("state");
export const demoEmpty = () => params().get("state") === "empty";

const icon = { signal: Flag, pause: CirclePause, move: MoveRight, ask: Check };

function One({ did, undo }: Readonly<{ did: Did; undo: boolean }>) {
  const [undone, setUndone] = useState(false);
  const Icon = icon[did.kind];
  return (
    <figure className="flex w-full items-center gap-2.5 rounded-2xl border border-border-soft bg-background px-3 py-2.5 shadow-card motion-safe:animate-rise">
      <span className="flex size-7 flex-none items-center justify-center rounded-lg bg-blue/10 text-blue [&_svg]:size-4">
        <Icon aria-hidden />
      </span>
      <div className="min-w-0 flex-1 text-[12.5px]">
        <p className={undone ? "font-medium line-through" : "font-medium"}>{did.title}</p>
        <p className="truncate text-muted-foreground">{undone ? "Undone" : did.detail}</p>
      </div>
      {!undone && (
        <>
          <Button size="pill-sm" variant="outline">Open</Button>
          {undo && (
            <Button size="pill-sm" variant="ghost" onClick={() => setUndone(true)}>
              <Undo2 aria-hidden />
              Undo
            </Button>
          )}
        </>
      )}
    </figure>
  );
}

function Summary({ items }: Readonly<{ items: Did[] }>) {
  return (
    <figure className="w-full overflow-hidden rounded-2xl border border-border-soft bg-background shadow-card motion-safe:animate-rise">
      <figcaption className="border-b border-border-soft px-3.5 py-2.5 text-[12.5px] font-medium">
        What I did · {items.length} things
      </figcaption>
      <ul className="divide-y divide-border-soft text-[12.5px]">
        {items.map((did) => (
          <li key={did.title} className="flex items-center gap-2 px-3.5 py-2">
            <Check className="size-3.5 flex-none text-blue" aria-hidden />
            <span className="min-w-0 flex-1 truncate">{did.title}</span>
            <button type="button" className="text-blue hover:underline">Open</button>
          </li>
        ))}
      </ul>
    </figure>
  );
}

export function DidCards({ items }: Readonly<{ items: Did[] }>) {
  if (demoEmpty()) return null;
  const v = demoVariant();
  if (v === "C") return <Summary items={items} />;
  const shown = v === "B" ? items : items.filter((d) => d.kind === "signal" || d.kind === "pause");
  return (
    <>
      {shown.map((did) => (
        <One key={did.title} did={did} undo={v === "A" ? did.kind === "pause" : true} />
      ))}
    </>
  );
}
