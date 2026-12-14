// A prototype's run buttons: Open starts it (for a persona, in the world of
// its situation) and Start over stops it and starts it again with its data
// made again from the demo (the project's reset command).

import type { Route } from "../../http.ts";
import type { ExplorationPrototypes } from "./prototypes.ts";
import type { PrototypeKeeper } from "./keeper.ts";

type Button = (act: (body: unknown) => unknown) => Route;

export function runRoutes(
  button: Button,
  prototypes: ExplorationPrototypes,
  keeper: PrototypeKeeper,
  of: { id: (body: unknown) => string; key: (body: unknown) => string },
): Record<string, Route> {
  const { id, key } = of;
  return {
    "POST /api/kobble/explorations/open": button(async (body) => {
      keeper.used(id(body), key(body));
      return {
        run: await prototypes.open(id(body), key(body), persona(body)),
      };
    }),
    "POST /api/kobble/explorations/start-over": button(async (body) => {
      keeper.used(id(body), key(body));
      return { run: await prototypes.startOver(id(body), key(body)) };
    }),
  };
}

// The persona a prototype is opened for, when one is.
function persona(body: unknown): string | undefined {
  const value = (body as { persona?: unknown } | null)?.persona;
  return typeof value === "string" && value ? value : undefined;
}
