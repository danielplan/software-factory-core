import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { componentWords } from "../src/extensions/explorations/component-words.ts";
import { doodleSeesProduct } from "../src/extensions/explorations/product-picture.ts";

// The product's own parts, told to Doodle each turn, so a screen way is made
// of its real components (and a part it names is one that exists).

const GALLERY = "web/src/components/button.stories.tsx";

function shop(options: { gallery?: boolean; components?: boolean } = {}) {
  const { gallery = true, components = true } = options;
  const project = mkdtempSync(join(tmpdir(), "component-words-"));
  const files: Record<string, string> = {
    "factory/factory.json": JSON.stringify({
      name: "Co",
      tracker: "none",
      kits: [],
      extensions: [],
      products: ["web"],
    }),
    "web/product.json": JSON.stringify({
      id: "web",
      name: "Shop",
      kind: "web-app",
      about: "Where customers order.",
      users: [],
    }),
    "web/src/orders/page.tsx": "// The orders page.\nexport {};",
    "web/node_modules/lib/components/skip.tsx": "export {};",
    ...(components
      ? {
          "web/src/components/order-row.tsx":
            "// One order in a list: its number, its date and its total.\nexport {};",
          "web/src/components/button.tsx": "export {};",
          "web/src/components/button.test.tsx": "// A test.",
          "web/src/components/gallery-card.tsx": "// A photo with its name.",
        }
      : {}),
    ...(gallery ? { [GALLERY]: "// Button, in every state." } : {}),
  };
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(project, path)), { recursive: true });
    writeFileSync(join(project, path), text);
  }
  return { project, root: join(project, "factory") };
}

test("the product's components are listed, each with what it is for", () => {
  const { project, root } = shop();
  const words = componentWords(root, project);
  assert.match(words, /## The product's real parts/);
  assert.match(
    words,
    /- web\/src\/components\/order-row\.tsx: One order in a list/,
  );
  assert.match(words, /- web\/src\/components\/button\.tsx$/m);
});

test("tests, stories, screens and installed packages are not parts", () => {
  const { project, root } = shop();
  const parts = componentWords(root, project).split("Its gallery")[0] ?? "";
  assert.doesNotMatch(parts, /button\.test|\.stories\.|orders\/page|skip/);
});

test("a part whose name only starts like a gallery's is still a part", () => {
  const { project, root } = shop({ gallery: false });
  const words = componentWords(root, project);
  assert.match(words, /- web\/src\/components\/gallery-card\.tsx: A photo/);
  assert.match(words, /It keeps no gallery/);
});

test("a gallery the product keeps is named", () => {
  const { project, root } = shop();
  assert.match(
    componentWords(root, project),
    /Its gallery[^\n]*\n- web\/src\/components\/button\.stories\.tsx/,
  );
});

test("a product with no gallery is told to copy the real markup and styles", () => {
  const { project, root } = shop({ gallery: false });
  const words = componentWords(root, project);
  assert.match(words, /copy the real markup and styles/i);
  assert.doesNotMatch(words, /Its gallery/);
});

test("a product with no components says nothing", () => {
  const { project, root } = shop({ components: false, gallery: false });
  assert.equal(componentWords(root, project), "");
});

test("Doodle sees the parts with the product at every turn", () => {
  const { project, root } = shop();
  assert.match(
    doodleSeesProduct(root, project),
    /## The product's real parts/,
  );
});
