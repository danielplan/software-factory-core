// Explorations from the short-lived goal-first shape (early December 2026)
// kept a `goal` on the exploration and a Goal card on the board. Both are
// gone: read without them, so those explorations still open; the next
// save writes them without.

type Loose = Record<string, unknown>;

const isObject = (data: unknown): data is Loose =>
  typeof data === "object" && data !== null && !Array.isArray(data);

// An exploration's record without its goal.
export function withoutGoal(data: unknown): unknown {
  if (!isObject(data) || !("goal" in data)) return data;
  return Object.fromEntries(
    Object.entries(data).filter(([key]) => key !== "goal"),
  );
}

// A board without the Goal card and the arrows to or from it.
export function withoutGoalCard(data: unknown): unknown {
  if (!isObject(data)) return data;
  const { things, links } = data;
  if (!Array.isArray(things) || !Array.isArray(links)) return data;
  const goals = new Set(
    things.flatMap((thing: unknown) =>
      isObject(thing) && thing["kind"] === "goal" ? [thing["id"]] : [],
    ),
  );
  if (goals.size === 0) return data;
  return {
    ...data,
    things: things.filter(
      (thing: unknown) => !(isObject(thing) && goals.has(thing["id"])),
    ),
    links: links.filter(
      (link: unknown) =>
        !(isObject(link) && (goals.has(link["from"]) || goals.has(link["to"]))),
    ),
  };
}
