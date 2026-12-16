// A folder copied copy-on-write: it takes no room on the disk until a file
// in it changes, and a file changed in the copy never changes the original.

import { run } from "@software-factory/core";

// `cp -c` on a Mac (APFS clonefile), `--reflink=always` on Linux. Fails
// where the disk cannot, instead of a slow full copy.
export async function cloneFolder(from: string, to: string): Promise<void> {
  if (process.platform === "darwin") await run("cp", ["-cR", from, to]);
  else if (process.platform === "linux")
    await run("cp", ["-R", "--reflink=always", from, to]);
  else throw new Error("No copy-on-write copies here.");
}
