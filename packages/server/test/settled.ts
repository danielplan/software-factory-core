import type { BoardWork } from "../src/extensions/factory/builder/board-work.ts";

// A minute, not seconds: the whole check runs beside other cards' checks, and
// work here runs git and programs of its own.
export async function settled(work: BoardWork) {
  for (let i = 0; i < 2400; i++) {
    await new Promise((done) => setTimeout(done, 25));
    const view = work.view();
    if (
      !view.builder.working &&
      view.coach.working === null &&
      !work.merges.working()
    ) {
      await work.refresh();
      const again = work.view();
      // Reading the board may wake a merge that waited, so it is asked again.
      if (
        !again.builder.working &&
        again.coach.working === null &&
        !work.merges.working()
      )
        return;
    }
  }
  throw new Error("The work did not settle.");
}
