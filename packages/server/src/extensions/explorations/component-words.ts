// The product's real parts, told to Doodle each turn: its components (the
// files in its components folders, each with what it says it is for) and the
// gallery it keeps to see a part on its own, so a screen way is drawn from
// parts that exist, in their real markup and styles, and none is invented.
// A product with no gallery is told to copy a part's markup and styles from
// its code.

import { existsSync } from "node:fs";
import { join, relative } from "node:path";

import { findProducts } from "@software-factory/core";

import { CODE, filesIn, firstComment, TESTS } from "./code-files.ts";

const MOST_PARTS = 40;
const MOST_GALLERY = 10;

// A part lives in a folder named for parts, not in a screen's folder.
const PART_FOLDER = /(^|\/)(components?|ui|parts|widgets|shared)\//;
// A gallery: stories, or a page kept to show the parts.
const GALLERY =
  /\.stories\.|(^|\/)(gallery|storybook|styleguide|showcase)(\/|\.|$)/i;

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
    const about = firstComment(join(project, path));
    return about ? `- ${path}: ${about}` : `- ${path}`;
  };
  return [
    "## The product's real parts",
    "A screen way is built from these, only the part the choice is about, with the little around it that gives context. Read the ones you use before you draw:",
    ...parts.slice(0, MOST_PARTS).map(line),
    ...(parts.length > MOST_PARTS
      ? [`- and ${String(parts.length - MOST_PARTS)} more`]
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
