// PROTOTYPE (made-up data): what Sprocket did, shown as cards in the chat.

import { Check, CirclePause, Flag, MoveRight } from "lucide-react";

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

function One({ did }: Readonly<{ did: Did }>) {
  const Icon = icon[did.kind];
  return (
    <figure className="flex w-full items-center gap-2.5 rounded-2xl border border-border-soft bg-background px-3 py-2.5 shadow-card motion-safe:animate-rise">
      <span className="flex size-7 flex-none items-center justify-center rounded-lg bg-blue/10 text-blue [&_svg]:size-4">
        <Icon aria-hidden />
      </span>
      <div className="min-w-0 flex-1 text-[12.5px]">
        <p className="font-medium">{did.title}</p>
        <p className="truncate text-muted-foreground">{did.detail}</p>
      </div>
      <Button size="pill-sm" variant="outline">Open</Button>
    </figure>
  );
}

export function DidCards({ items }: Readonly<{ items: Did[] }>) {
  if (demoEmpty()) return null;
  return (
    <>
      {items
        .filter((d) => d.kind === "signal" || d.kind === "pause")
        .map((did) => (
          <One key={did.title} did={did} />
        ))}
    </>
  );
}
