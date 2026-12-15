import {
  pretendBackend,
  type PretendBackend,
  type Service,
} from "./pretend-backend.ts";
import type { Data } from "./situations.ts";
import { worldLink, type World } from "./world.ts";

// The pretend backend on the factory's shared world: its data is the
// world's tables, its changes go to the world, and every two seconds it
// looks for others' changes; then `refresh` makes the screens load again.
// The app checks what it is given as it checks the real backend, so a world
// the app cannot read shows as an error, not as made-up screens. A state
// that says the service is failing or slow makes the backend answer so: the
// app's problem screen or loading screen shows. `refresh(true)` starts the
// screens from loading again (another state), `refresh(false)` only loads
// the data again (a change inside the same state).

// The app's data in the world's tables: the items are the "items" table.
export function fromWorld(world: World): Data {
  return { items: (world.tables.items ?? []) as Data["items"] };
}

export function serviceOf(world: World): Service {
  return {
    ...(world.failing ? { failing: true } : {}),
    ...(world.slow_ms ? { slow_ms: world.slow_ms } : {}),
  };
}

export async function sharedWorldBackend(
  url: string,
  refresh: (another: boolean) => void,
): Promise<{ backend: PretendBackend; situation: string; stop: () => void }> {
  const link = worldLink(url);
  const world = await link.read();
  const backend = pretendBackend(fromWorld(world), link, serviceOf(world));
  let shown = world;
  const stop = link.follow((next) => {
    const another =
      next.situation !== shown.situation ||
      JSON.stringify(serviceOf(next)) !== JSON.stringify(serviceOf(shown));
    shown = next;
    backend.replace(fromWorld(next), serviceOf(next));
    refresh(another);
  });
  return { backend, situation: world.situation, stop };
}
