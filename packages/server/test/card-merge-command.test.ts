import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { pressMerge } from "../src/cards/merge.ts";
import { Refused } from "../src/refused.ts";

// `card merge` presses the running factory's Merge, as its page does: what
// the factory refuses (a card that needs you, without --anyway) it says.

test("card merge: presses Merge on the running factory and says what it said", async () => {
  const project = mkdtempSync(join(tmpdir(), "merge-command-"));
  mkdirSync(join(project, "factory", "settings"), { recursive: true });
  writeFileSync(join(project, "factory", "factory.json"), "{}");
  const pressed: unknown[] = [];
  const server = createServer((incoming, response) => {
    let text = "";
    incoming.on("data", (chunk) => (text += String(chunk)));
    incoming.on("end", () => {
      const body = JSON.parse(text) as { number: number; anyway?: boolean };
      pressed.push([incoming.url, body]);
      const refused = body.number === 4 && !body.anyway;
      response.writeHead(refused ? 400 : 200);
      response.end(
        JSON.stringify(
          refused
            ? { error: "#4 has something not seen: the data." }
            : { merging: true, after: body.number === 5 ? 4 : null },
        ),
      );
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  writeFileSync(
    join(project, "factory", "settings", "running.json"),
    JSON.stringify({
      port: (server.address() as AddressInfo).port,
      pid: process.pid,
    }),
  );
  const said: string[] = [];
  const out = (line: string) => {
    said.push(line);
  };
  try {
    await assert.rejects(
      pressMerge(4, false, project, out),
      (error) => error instanceof Refused && /not seen/.test(error.message),
    );
    await pressMerge(4, true, project, out);
    await pressMerge(5, false, project, out);
  } finally {
    server.close();
  }
  assert.deepEqual(pressed, [
    ["/api/kobble/factory/merge", { number: 4 }],
    ["/api/kobble/factory/merge", { number: 4, anyway: true }],
    ["/api/kobble/factory/merge", { number: 5 }],
  ]);
  assert.match(said[0] ?? "", /#4 is being merged/);
  assert.equal(said[1], "#5 merges after #4.");
});
