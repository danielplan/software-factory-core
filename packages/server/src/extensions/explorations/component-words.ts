// The product's real parts, told to Doodle each turn: its components (the
// files in its components folders, each with what it says it is for) and the
// gallery it keeps to see a part on its own, so a screen way is drawn from
// parts that exist, in their real markup and styles, and none is invented.
// A product with no gallery is told to copy a part's markup and styles from
// its code.

import { existsSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

import { findProducts } from "@software-factory/core";

import { CODE, filesIn, firstComment, TESTS } from "./code-files.ts";
import { elementRuleLines } from "./element-rules.ts";
import { classStrings } from "./part-classes.ts";

const MOST_PARTS = 40;
const MOST_GALLERY = 10;
const MOST_WORDS = 8;

// The product's words: the json files of its locales, messages or i18n folder.
const WORDS = /(^|\/)(locales?|i18n|lang|messages)\/.*\.json$/i;
const ENGLISH = /(^|\/)en([-_][a-z]+)?(\/|\.json$)/i;
const SKIPPED_WORDS = /(^|\/)(dist|build|coverage)\//;

// A part lives in a folder named for parts, not in a screen's folder.
const PART_FOLDER = /(^|\/)(components?|ui|parts|widgets|shared)\//;
// A gallery: stories, or a page kept to show the parts.
const GALLERY =
  /\.stories\.|(^|\/)(gallery|storybook|styleguide|showcase)(\/|\.|$)/i;

// What a sketch made of these parts is, and how a piece that is new is made.
const COLLAGE = [
  "The sketch is a collage of these parts.",
  "A piece the idea needs that none of them is, you draw to fit them: their classes, colours, spacing, corners, icons and words, the behaviour of its kind (a filter like the product's other filters).",
  'Mark only that piece data-new="…"; a piece none of these parts is near (a map, a chart) is always marked "A new kind of part", never a name of its own, and invents no style.',
];

export function componentWords(root: string, project: string): string {
  const files = findProducts(root)
    .products.filter((product) => existsSync(product.folder))
    .flatMap((product) =>
      filesIn(product.folder).map((file) => join(product.folder, file)),
    );
  const paths = files.map((file) => relative(project, file));
  const gallery = paths.filter((path) => GALLERY.test(path));
  const parts = paths.filter(
    (path) =>
      CODE.test(path) &&
      PART_FOLDER.test(path) &&
      !TESTS.test(path) &&
      !GALLERY.test(path),
  );
  if (parts.length === 0) return "";
  const line = (path: string) => {
    const full = join(project, path);
    const about = firstComment(full);
    const classes = classStrings(readFileSync(full, "utf8"));
    return [
      about ? `- ${path}: ${about}` : `- ${path}`,
      ...(classes.length > 0
        ? ["  classes: " + classes.map((one) => JSON.stringify(one)).join(" ")]
        : []),
    ].join("\n");
  };
  const words = wordsFiles(paths);
  const rules = elementRuleLines(project, paths);
  return [
    "## The product's real parts",
    "Before you draw a screen way, read every part it uses, every time, also around a piece that does not exist yet: build its card, buttons and rows from these parts and draw by hand only the missing piece. Take the classes, the words and the sample data from the code, never from your head.",
    ...COLLAGE,
    ...parts.slice(0, MOST_PARTS).map(line),
    ...(parts.length > MOST_PARTS
      ? [`- and ${String(parts.length - MOST_PARTS)} more`]
      : []),
    "A class means what the framework says it means (Tailwind: a step is 0.25rem, so py-6 is 1.5rem, h-9 2.25rem, gap-6 1.5rem): write its exact CSS, gaps included, with the radius, shadow and colours from the theme file. When a part does not fit, show less of the screen, never tighter values.",
    ...(rules.length > 0
      ? [
          "The theme's own element rules: take fonts and text colours from these, never from the names of its tokens:",
          ...rules,
        ]
      : []),
    ...(words.length > 0
      ? [
          "The product's own words (use them, never words of your own):",
          ...words.map((path) => `- ${path}`),
        ]
      : []),
    ...(gallery.length > 0
      ? [
          "Its gallery (each part rendered on its own; take the markup and styles from what it shows):",
          ...gallery.slice(0, MOST_GALLERY).map((path) => `- ${path}`),
        ]
      : [
          "It keeps no gallery: copy the real markup and styles of each part you use from its code into the drawing, with the rules of its real class names.",
        ]),
  ].join("\n");
}

// The files that hold the product's words, one language: the English ones
// when there are any, else the first language found.
function wordsFiles(paths: string[]): string[] {
  const all = paths.filter(
    (path) => WORDS.test(path) && !SKIPPED_WORDS.test(path),
  );
  const english = all.filter((path) => ENGLISH.test(path));
  return (english.length > 0 ? english : all.slice(0, MOST_WORDS)).slice(
    0,
    MOST_WORDS,
  );
}
