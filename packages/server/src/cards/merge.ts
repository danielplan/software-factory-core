// `card merge`: the owner's Merge, pressed on the running factory as its page
// presses it (merge-routes.ts), so it refuses what the page refuses.

import { kobbleHere } from "../owner/reach.ts";

export async function pressMerge(
  number: number,
  anyway: boolean,
  project: string,
  out: (line: string) => void,
): Promise<void> {
  const done = await kobbleHere(project).press<{
    merged?: number;
    after?: number | null;
  }>("/api/kobble/factory/merge", {
    number,
    ...(anyway ? { anyway } : {}),
  });
  if (done.merged !== undefined) out(`Merged #${String(number)}.`);
  else if (done.after)
    out(`#${String(number)} merges after #${String(done.after)}.`);
  else
    out(
      `#${String(number)} is being merged: main is brought in, all tests run, then it merges. The card says where it is.`,
    );
}
