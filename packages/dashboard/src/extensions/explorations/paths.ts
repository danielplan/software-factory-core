// Where an exploration is opened.

export const explorationPath = (id: string) =>
  `/explorations/${encodeURIComponent(id)}`;
