// The hook Claude Code and Codex run before an agent opens a picture. An
// agent often asks for a screenshot and for the picture in one go, and would
// look before it is saved. The hook hands the call to the factory (the
// address is its argument), which answers once the agent's browser is done:
// with nothing, or with a refusal when there is no new picture.

import { readFileSync } from "node:fs";
import { request } from "node:http";

// Not fetch: it gives up on its own after five minutes without an answer.
const url = process.argv[2];
if (url)
  request(url, { method: "POST" }, (answer) => {
    answer.pipe(process.stdout);
  })
    // A factory that does not answer holds nothing back.
    .on("error", () => undefined)
    .end(readFileSync(0));
