// Helpers of the tests of ways on the board (drawing-ways*.test.ts).

// A way's draw call.
export const way = (
  title: string,
  letter: string,
): [string, Record<string, unknown>] => [
  "draw",
  {
    kind: "html",
    title,
    html: `<b>${title}</b>`,
    way: letter,
  },
];

// A drawing as the board keeps it, for the tests of what waits for a pick.
export const drawing = (id: string, extra: Record<string, unknown>) =>
  ({
    id,
    kind: "drawing",
    agreed: false,
    place: null,
    by: "kobold",
    title: id,
    drawing: { form: "html", html: "<b>x</b>" },
    ...extra,
  }) as never;
