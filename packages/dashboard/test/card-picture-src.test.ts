import assert from "node:assert/strict";
import { test } from "node:test";

import { cardPictureSrc, mermaidOf } from "../src/lib/card-picture.ts";

// Where a picture in a card's text is shown from: a link on the web as it
// is, a path under the factory's folder from the factory, and no other.

test("a picture kept under the factory's folder is asked from the factory", () => {
  assert.equal(
    cardPictureSrc(
      "factory/kobble/explorations/X-6/pictures/drawing-1-abcd1234.png",
    ),
    "/api/kobble/factory/picture?path=factory%2Fkobble%2Fexplorations%2FX-6%2Fpictures%2Fdrawing-1-abcd1234.png",
  );
});

test("a link on the web is shown from there", () => {
  const link = "https://github.com/o/r/blob/main/p.png?raw=true";
  assert.equal(cardPictureSrc(link), link);
});

test("a file the code host on this computer gives is shown from there", () => {
  const file = "/api/add-ons/local/file?branch=abc&path=factory%2Fruns%2Fa.png";
  assert.equal(cardPictureSrc(file), file);
});

test("anything else has no place to be shown from", () => {
  for (const src of [
    "app/logo.png",
    "/etc/passwd.png",
    "/api/add-ons/local/request?number=1",
    "../factory/x.png",
    "http://insecure.example/x.png",
    "data:image/png;base64,AAAA",
    "javascript:alert(1)",
    "//evil.example/x.png",
    "factory/../secret.png",
    "",
  ])
    assert.equal(cardPictureSrc(src), null, src);
});

test("a code block in Mermaid is told from any other", () => {
  assert.equal(
    mermaidOf("language-mermaid", "graph TD\n A-->B\n"),
    "graph TD\n A-->B",
  );
  assert.equal(mermaidOf("language-ts", "const a = 1"), null);
  assert.equal(mermaidOf(undefined, "x"), null);
});
