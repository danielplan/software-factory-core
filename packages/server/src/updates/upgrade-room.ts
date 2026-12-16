// The upgrade's copy of the project, made once the disk has room for it:
// below the room a copy needs, the project's copies nobody uses are tidied
// first, and when there is still too little the upgrade waits (it is
// tried again later) and says why in plain words.

import { roomProblem, shortOfRoom } from "../disk-room.ts";
import { tidyCopies } from "../prototypes/upkeep.ts";

export async function roomForUpgradeCopy(
  project: string,
  // The folder the copy is made in.
  copies: string,
  // The disk's free space (the tests give their own).
  free?: () => number,
): Promise<void> {
  const short = await shortOfRoom({
    folder: copies,
    ...(free ? { free } : {}),
    tidy: () =>
      tidyCopies({
        project,
        finished: () => false,
        busy: () => false,
        days: () => 0,
      }),
  });
  if (short !== null)
    throw new Error(
      `The copy for the upgrade could not be made: ${roomProblem(short)}`,
    );
}
