// Where an exploration is opened.

export const explorationPath = (id: string) =>
  `/explore/${encodeURIComponent(id)}`;
