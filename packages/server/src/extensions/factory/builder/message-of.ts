// What went wrong, in words.
export const messageOf = (error: unknown): string =>
  error instanceof Error ? error.message : String(error);
