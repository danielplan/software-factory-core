// The one pretend backend of the app, used by the component tests (through
// MSW in Node) and the prototype (through MSW's service worker), so both see
// the same behaviour. It starts from a situation's data
// (prototype/situations.ts), or from the factory's shared world when there
// is one (prototype/shared-world.ts), and then writes its changes there too.
// A new request of the app gets its answer here, the way the real backend
// will answer it, refusals included. A state may say the service is failing
// (every request is refused with 503) or slow (every answer waits `slow_ms`),
// so the app's problem screen and loading screen can be seen.

import { normalDay, type Data } from "./situations.ts";
import type { Change } from "./world.ts";

type Answer = { status: number; body: object };

export type PretendBackend = {
  answer: (
    method: string,
    path: string,
    body?: unknown,
  ) => Promise<Answer | undefined>;
  // The data starts again from this, as when the shared world changed.
  replace: (data: Data, service?: Service) => void;
};

// How the service behaves in a state: as usual, or failing, or slow.
export type Service = { failing?: boolean; slow_ms?: number };

// Where the changes go besides the pretend backend's own copy.
type Store = { write: (changes: Change[]) => Promise<void> };

type NewItem = { name: string; note: string };

function newItemOf(body: unknown): NewItem | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const { name, note } = body as Record<string, unknown>;
  if (typeof name !== "string" || name.trim() === "") return undefined;
  return { name: name.trim(), note: typeof note === "string" ? note : "" };
}

const wait = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

export function pretendBackend(
  start: Data = normalDay(),
  store?: Store,
  startService: Service = {},
): PretendBackend {
  let data = structuredClone(start);
  let service = startService;

  async function add(body: unknown): Promise<Answer> {
    const fields = newItemOf(body);
    if (!fields)
      return {
        status: 400,
        body: { error: "invalid_item", message: "An item needs a name." },
      };
    const item = {
      id: `item-${crypto.randomUUID()}`,
      ...fields,
      updated_at: new Date().toISOString(),
    };
    data.items.push(item);
    await store?.write([{ table: "items", op: "add", row: item }]);
    return { status: 201, body: item };
  }

  async function answer(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<Answer | undefined> {
    if (path !== "/api/items") return undefined;
    if (service.slow_ms) await wait(service.slow_ms);
    if (service.failing)
      return {
        status: 503,
        body: {
          error: "service_unavailable",
          message: "The service is not answering.",
        },
      };
    if (method === "GET") return { status: 200, body: data };
    if (method === "POST") return add(body);
    return undefined;
  }

  return {
    answer,
    replace: (next, nextService = {}) => {
      data = structuredClone(next);
      service = nextService;
    },
  };
}
