// 0.15.36: Signals takes in interviews, and Explorations shows only open
// boards. An exploration that waited, or was kept for later, is moved on
// when the factory next starts (a waiting one becomes a signal, one kept for
// later a Planned card in To do), so the upgrade only says which there are.
// Interviews that are recordings need ffmpeg and Whisper on this computer:
// setup can install them, and an interview that cannot be read says so on
// its row, so the upgrade leaves nothing to the owner.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

type Said = { done: string[]; left: string[] };

// How many explorations are in each of the old states.
function oldStates(root: string): { waiting: number; later: number } {
  const folder = join(root, "kobble", "explorations");
  const statuses = existsSync(folder)
    ? readdirSync(folder).map((id) => statusOf(join(folder, id)))
    : [];
  return {
    waiting: statuses.filter((one) => one === "waiting").length,
    later: statuses.filter((one) => one === "later").length,
  };
}

function statusOf(folder: string): unknown {
  try {
    const file = join(folder, "exploration.json");
    return (JSON.parse(readFileSync(file, "utf8")) as { status?: unknown })
      .status;
  } catch {
    // Not an exploration's folder; nothing to say about it.
    return null;
  }
}

export function onePagePerStage({ root }: { root: string }): Said {
  const { waiting, later } = oldStates(root);
  const done: string[] = [];
  if (waiting > 0)
    done.push(
      `${String(waiting)} waiting exploration${waiting === 1 ? "" : "s"} become signals when the factory next starts.`,
    );
  if (later > 0)
    done.push(
      `${String(later)} exploration${later === 1 ? " kept for later becomes a Planned card" : "s kept for later become Planned cards"} in To do when the factory next starts.`,
    );
  return { done, left: [] };
}
