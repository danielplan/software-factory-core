// The links and pictures of a Markdown page, set to where things are after
// the move. Remark finds them, so a link shown as an example in a code block
// stays as it is written.

import type { Nodes } from "mdast";
import { remark } from "remark";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import { visit } from "unist-util-visit";

import type { Edit } from "./edits.ts";
import {
  between,
  folderOf,
  joined,
  leadsTo,
  type Page,
  type Repo,
} from "./place.ts";

const reader = remark().use(remarkFrontmatter).use(remarkGfm);

export function linkEdits(repo: Repo, page: Page, text: string): Edit[] {
  const edits: Edit[] = [];
  visit(reader.parse(text), (node) => {
    for (const { at, target } of targetsIn(node, text)) {
      const now = relinked(repo, page, target);
      if (now !== target)
        edits.push({ from: at, to: at + target.length, text: now });
    }
  });
  return edits;
}

type Target = { at: number; target: string };

const OPENING: Partial<Record<Nodes["type"], RegExp>> = {
  link: /\]\(\s*<?/,
  image: /\]\(\s*<?/,
  definition: /\]:\s*<?/,
};

// The addresses a piece of the page holds, with where each is written.
function targetsIn(node: Nodes, text: string): Target[] {
  const [start, end] = placed(node);
  if (node.type === "html") return inHtml(text.slice(start, end), start);
  // After the words of a link: they may hold a picture with its own address.
  const words = node.type === "link" ? node.children.at(-1) : undefined;
  const from = words ? placed(words)[1] : start;
  const opened = OPENING[node.type]?.exec(text.slice(from, end));
  if (!opened) return [];
  const at = from + opened.index + opened[0].length;
  const rest = text.slice(at, end);
  const close = (opened[0].endsWith("<") ? />/ : /[\s)]|$/).exec(rest);
  const target = close ? rest.slice(0, close.index) : rest;
  return target === "" ? [] : [{ at, target }];
}

const placed = ({ position }: Nodes): [number, number] => [
  position?.start.offset ?? 0,
  position?.end.offset ?? 0,
];

function inHtml(html: string, start: number): Target[] {
  const written = /\b(?:src|href)\s*=\s*(?:"([^"]*)"|'([^']*)')/g;
  return [...html.matchAll(written)].map((found) => {
    const target = found[1] ?? found[2] ?? "";
    return {
      at: start + found.index + found[0].length - 1 - target.length,
      target,
    };
  });
}

// A link's address after the move: the same one when it still leads there.
export function relinked(repo: Repo, page: Page, address: string): string {
  const path = /^[^#?]*/.exec(address)?.[0] ?? "";
  if (path === "" || /^(?:[a-z][a-z\d+.-]*:|\/)/i.test(path)) return address;
  const target = decoded(path);
  const place = leadsTo(repo, page, target);
  if (place === joined(folderOf(page.to), target)) return address;
  const way = between(folderOf(page.to), place);
  const dot = path.startsWith("./") && !way.startsWith(".") ? "./" : "";
  const slash = path.endsWith("/") ? "/" : "";
  const written = target === path ? way : encodeURI(way);
  return dot + written + slash + address.slice(path.length);
}

function decoded(path: string): string {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}
