// Doodle's table as its tool is called: `draw`, kind table, with rows when
// the test names none.

export const table = (args: Record<string, unknown>) =>
  [
    "draw",
    {
      kind: "table",
      ...(args["id"]
        ? {}
        : { points: [{ label: "Work", cells: { A: "Small", B: "Large" } }] }),
      ...args,
    },
  ] as [string, Record<string, unknown>];
