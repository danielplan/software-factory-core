// The small numbers beside a project in the picker: the cards the builder
// is working on now, and the signals nobody has looked at yet. Read from
// the project's own factory through its app API, so the hub holds none of
// its records.

export type Badges = { building: number; signals: number };

export const NO_BADGES: Badges = { building: 0, signals: 0 };

const WAIT_MS = 1500;

async function read(
  port: number,
  token: string,
  path: string,
): Promise<unknown> {
  const response = await fetch(
    `http://127.0.0.1:${String(port)}/api/app/${path}`,
    {
      headers: { authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(WAIT_MS),
    },
  );
  return response.ok ? ((await response.json()) as unknown) : null;
}

function listOf(body: unknown, name: string): unknown[] {
  const list =
    typeof body === "object" && body !== null
      ? (body as Record<string, unknown>)[name]
      : null;
  return Array.isArray(list) ? list : [];
}

// A factory that does not answer, or has no board or no Signals, counts
// none of it.
export async function badgesOf(factory: {
  port: number;
  token: string;
}): Promise<Badges> {
  const [cards, signals] = await Promise.all([
    read(factory.port, factory.token, "cards").catch(() => null),
    read(factory.port, factory.token, "signals").catch(() => null),
  ]);
  return {
    building: listOf(cards, "cards").filter(
      (card) => (card as { working?: unknown }).working === true,
    ).length,
    signals: listOf(signals, "signals").filter(
      (signal) => (signal as { status?: unknown }).status === "new",
    ).length,
  };
}
