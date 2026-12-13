// The chat waits while Doodle builds a prototype of the exploration (or has
// one waiting its turn): the team follows that one build, and writes again
// once it is ready. The server refuses words meanwhile too.

export function buildingNow(runs: readonly { making: boolean }[]): boolean {
  return runs.some((run) => run.making);
}
