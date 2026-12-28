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
          "web/src/components/card.tsx":
            '// A framed block.\nimport { Icon } from "lucide-react";\nexport const Card = () => <div className="bg-card flex flex-col gap-6 rounded-xl border py-6 shadow-sm">{"Not a class list"}</div>;\nconst size = { default: "h-9 px-4 py-2", sm: "h-8 gap-1.5" };',
          "web/src/index.css":
            ":root { --font-display: Fraunces; }\n@layer base {\n  body { @apply bg-background text-foreground; font-family: var(--font-sans); }\n  h1, h2 { font-family: var(--font-sans); font-weight: 600; }\n  .card-note { color: red; }\n}",
          "web/node_modules/x/skip.css": "body { color: blue; }",
          "web/public/locales/en/home.json": "{}",
          "web/public/locales/de/home.json": "{}",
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
  assert.match(doodleSeesProduct(root, project), /## The product's real parts/);
});

test("each part carries the real class values its code holds, not words", () => {
  const { project, root } = shop();
  const words = componentWords(root, project);
  assert.match(
    words,
    /card\.tsx: A framed block\.\n {2}classes: "bg-card flex flex-col gap-6 rounded-xl border py-6 shadow-sm"/,
  );
  assert.match(words, /"h-9 px-4 py-2"/);
  assert.doesNotMatch(words, /Not a class list|lucide-react/);
});

test("Doodle is told to copy a class as it means, never by eye", () => {
  const { project, root } = shop();
  assert.match(componentWords(root, project), /a step is 0\.25rem/);
});

test("the product's own words files are named, one language", () => {
  const { project, root } = shop();
  const words = componentWords(root, project);
  assert.match(
    words,
    /own words[^\n]*\n- web\/public\/locales\/en\/home\.json/,
  );
  assert.doesNotMatch(words, /locales\/de/);
});

test("Doodle reads the parts every time, around a missing piece too", () => {
  const { project, root } = shop();
  assert.match(
    componentWords(root, project),
    /Before you draw a screen way, read every part it uses, every time/,
  );
  assert.match(
    componentWords(root, project),
    /around a piece that does not exist yet/,
  );
});

test("the theme's own element rules are told, so fonts and colours are not guessed from token names", () => {
  const { project, root } = shop();
  const words = componentWords(root, project);
  assert.match(words, /element rules[^\n]*\n- web\/src\/index\.css: /);
  assert.match(words, /body \{ @apply bg-background text-foreground;/);
  assert.match(words, /h1, h2 \{ font-family: var\(--font-sans\)/);
  assert.doesNotMatch(words, /card-note|color: blue/);
});

test("a class becomes its exact CSS, and a sketch shows less rather than tighter", () => {
  const { project, root } = shop();
  const words = componentWords(root, project);
  assert.match(words, /exact CSS, gaps included/);
  assert.match(words, /show less of the screen, never tighter values/);
});

test("Doodle is told the sketch is a collage, and a new piece fits the real ones and is the only one marked", () => {
  const { project, root } = shop();
  const words = componentWords(root, project);
  assert.match(words, /The sketch is a collage of these parts/);
  assert.match(words, /draw to fit them: their classes, colours, spacing/);
  assert.match(words, /a filter like the product's other filters/);
  assert.match(words, /Mark only that piece data-new="…"/);
  assert.match(words, /"A new kind of part", never a name of its own/);
});

test("design pages that hold examples are named as the gallery", () => {
  const { project, root } = shop({ gallery: false });
  const pages = {
    "docs/design/components/button.md":
      "# Button\n\n```tsx good: One main button\n<Button />\n```\n",
    "docs/design/components/words.md": "# Words\n\nPlain.\n",
  };
  for (const [path, text] of Object.entries(pages)) {
    mkdirSync(dirname(join(project, path)), { recursive: true });
    writeFileSync(join(project, path), text);
  }
  const words = componentWords(root, project);
  assert.match(
    words,
    /design guide is its gallery[^\n]*\n- docs\/design\/components\/button\.md/,
  );
  assert.doesNotMatch(words, /words\.md|copy the real markup/);
});
