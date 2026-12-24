import assert from "node:assert/strict";
import { chmodSync, mkdtempSync, realpathSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { test } from "node:test";

import { pidsRunningIn, portsRunningIn } from "../src/listener.ts";

// lsof ends with status 1 when a program it was asked about has just ended,
// after listing all the others. A busy computer has such programs all the
// time: what it listed still counts.
test(
  "what runs in a folder is told even when another program has just ended",
  { skip: process.platform === "win32" },
  (t) => {
    const folder = realpathSync(mkdtempSync(join(tmpdir(), "listener-")));
    const bin = mkdtempSync(join(tmpdir(), "listener-lsof-"));
    writeFileSync(
      join(bin, "lsof"),
      `#!/bin/sh
case "$*" in
  *cwd*) printf 'p41\\nn${folder}\\n' ;;
  *) printf 'p41\\nn127.0.0.1:5173\\np42\\nn127.0.0.1:4300\\n' ;;
esac
exit 1
`,
    );
    chmodSync(join(bin, "lsof"), 0o755);
    const path = process.env.PATH;
    process.env.PATH = `${bin}${delimiter}${String(path)}`;
    t.after(() => {
      process.env.PATH = path;
    });

    assert.deepEqual(portsRunningIn(folder), [5173]);
    assert.deepEqual(pidsRunningIn(folder), [41]);
  },
);
