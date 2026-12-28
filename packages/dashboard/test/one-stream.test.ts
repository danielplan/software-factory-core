import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

// A browser keeps six connections open to one server, over all its tabs. A
// page that holds several streams fills them, and every tab then waits for
// answers that never come. So the page has one stream, and its parts read
// what it brings (useStateRead).
test("only the page itself opens the stream of changes", () => {
  const src = join(import.meta.dirname, "..", "src");
  const opens = globSync("**/*.{ts,tsx}", { cwd: src })
    .filter((file) =>
      /useFactoryState\(\)|new EventSource\(/.test(
        readFileSync(join(src, file), "utf8"),
      ),
    )
    .map((file) => file.replaceAll("\\", "/"))
    .sort((a, b) => a.localeCompare(b));
  assert.deepEqual(opens, ["api/live.ts", "app/app.tsx"]);
});
