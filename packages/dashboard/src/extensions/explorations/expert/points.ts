// Where a point of the Expert's sits in the chat, so a label can link back.

// The element a label links back to.
export function pointAnchor(point: string): string {
  return `point-${point}`;
}
