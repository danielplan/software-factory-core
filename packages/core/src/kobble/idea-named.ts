// Explorations from before the idea card (December 2026) kept the team's
// words as a `problem` on the exploration and a Problem card on the board
// (id and kind `problem`). Both are read as the idea: the words stay as they
// were, the card becomes the Idea card, and arrows to or from it follow it;
// the next save writes them the new way.

type Loose = Record<string, unknown>;

const isObject = (data: unknown): data is Loose =>
  typeof data === "object" && data !== null && !Array.isArray(data);

// An exploration's record with its `problem` read as its `idea`.
export function ideaFromProblem(data: unknown): unknown {
  if (!isObject(data) || !("problem" in data)) return data;
  const { problem, ...rest } = data;
  return "idea" in rest ? rest : { ...rest, idea: problem };
}

const renamed = (id: unknown) => (id === "problem" ? "idea" : id);

// A board with its Problem card read as the Idea card.
export function ideaCardFromProblem(data: unknown): unknown {
  if (!isObject(data)) return data;
  const { things, links } = data;
  if (!Array.isArray(things) || !Array.isArray(links)) return data;
  const old = (thing: unknown): thing is Loose =>
    isObject(thing) && thing.kind === "problem";
  if (!things.some(old)) return data;
  return {
    ...data,
    things: things.map((thing: unknown) =>
      old(thing) ? { ...thing, id: renamed(thing.id), kind: "idea" } : thing,
    ),
    links: links.map((link: unknown) =>
      isObject(link)
        ? { ...link, from: renamed(link.from), to: renamed(link.to) }
        : link,
    ),
  };
}
