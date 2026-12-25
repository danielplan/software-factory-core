// The ticket before which one goes when moved a step up or down in its list;
// undefined: it stays where it is.
export function stepTo(
  list: readonly string[],
  id: string,
  step: -1 | 1,
): string | null | undefined {
  const at = list.indexOf(id);
  const to = at + step;
  if (at === -1 || to < 0 || to >= list.length) return undefined;
  return step === -1 ? (list[to] ?? null) : (list[to + 1] ?? null);
}
