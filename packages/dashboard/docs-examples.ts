// Builds Kobble's own examples in: the `tsx` blocks of the design guide
// become components made of the real parts (what they may use is
// src/app/docs-scope.tsx), found at run time by their code. It also counts in
// how many places each component is used. No project's own docs are ever
// compiled or run: only this repository's, when Kobble is built.

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, posix, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

import { type Plugin, transformWithEsbuild } from "vite";

import { examplesIn } from "./src/lib/docs-blocks.ts";
import type { Usage } from "./src/lib/docs-drawn.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = join(HERE, "src");
const DOCS = resolve(HERE, "../../docs");
// The design guide's folder in docs/: where the factory's settings name its
// first page (`design` in factory.json).
export const GUIDE = guideFolder();
export const SCOPE = join(SRC, "app/docs-scope.tsx");

function guideFolder(): string {
  const settings = resolve(DOCS, "../factory/factory.json");
  const { design } = JSON.parse(readFileSync(settings, "utf8")) as {
    design: string[];
  };
  const page = design.find((path) => path.endsWith("/index.md"));
  if (!page) throw new Error("factory.json names no index of the design guide");
  return posix.relative("docs", posix.dirname(page));
}

export type DesignPage = { path: string; file: string; markdown: string };

// Every page of the design guide, by its path in docs/ without ".md".
export function designPages(docs: string = DOCS): DesignPage[] {
  return filesUnder(join(docs, GUIDE), /\.md$/).map((file) => ({
    file,
    path: relative(docs, file).split(sep).join("/").replace(/\.md$/, ""),
    markdown: readFileSync(file, "utf8"),
  }));
}

function filesUnder(folder: string, wanted: RegExp): string[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return filesUnder(path, wanted);
    return wanted.test(entry.name) ? [path] : [];
  });
}

// The names an example takes from the scope: its tags and the values it
// reads by a capital name.
const namesIn = (code: string) =>
  [...code.matchAll(/<\/?([A-Z]\w*)|\{\.{0,3}([A-Z]\w*)\b/g)].map(
    (found) => found[1] ?? found[2] ?? "",
  );

// The module's source, one component per example.
export function moduleFor(
  pages: DesignPage[],
  usage: Record<string, Usage> = {},
): string {
  const codes = [
    ...new Set(
      pages.flatMap((page) =>
        examplesIn(page.markdown).map((example) => example.code),
      ),
    ),
  ].filter(Boolean);
  const names = [...new Set(codes.flatMap(namesIn))].sort((a, b) =>
    a.localeCompare(b),
  );
  return [
    `import * as scope from ${JSON.stringify(SCOPE)};`,
    `const { ${names.join(", ")} } = scope;`,
    "export const examples = {",
    ...codes.map(
      (code) =>
        `  [${JSON.stringify(code)}]: function Example() {\n    return (<>\n${code}\n    </>);\n  },`,
    ),
    "};",
    `export const usage = ${JSON.stringify(usage)};`,
  ].join("\n");
}

// The source file an import names, without its ending.
function target(from: string, spec: string): string | null {
  if (spec.startsWith("@/")) return join(SRC, spec.slice(2));
  return spec.startsWith(".") ? resolve(dirname(from), spec) : null;
}

const bare = (file: string) => file.replace(/\.tsx?$/, "");

function areaOf(file: string): string {
  const [first, second] = relative(SRC, file).split(sep);
  if (first === "features" || first === "extensions") return second ?? first;
  return first === "app" ? "app" : "shared";
}

// How often a file uses what it imports from the component's file.
function usesIn(file: string, code: string, component: string): number {
  const imports = code.matchAll(/^import \{([^}]*)\} from "([^"]+)";/gm);
  let count = 0;
  for (const [, names = "", spec = ""] of imports) {
    const from = target(file, spec);
    if (!from || bare(from) !== component) continue;
    for (const name of names.split(",")) {
      const local = name.trim().split(" ").at(-1) ?? "";
      if (!local || name.trim().startsWith("type ")) continue;
      const used = new RegExp(`<${local}\\b|\\b${local}\\(`, "g");
      count += [...code.matchAll(used)].length;
    }
  }
  return count;
}

// In how many places each component page's file (the first after "See:") is
// used in the page's code.
export function usageOf(pages: DesignPage[]): Record<string, Usage> {
  const sources = filesUnder(SRC, /\.tsx?$/)
    .filter((file) => !/[\\/]docs-(scope|live)\.tsx$/.test(file))
    .map((file) => ({ file, code: readFileSync(file, "utf8") }));
  const found = pages
    .filter((page) => page.path.startsWith(`${GUIDE}/components/`))
    .flatMap((page) => {
      const see = /\*\*See:\*\*[^`]*`([^`]+)`/.exec(page.markdown)?.[1];
      if (!see) return [];
      const component = bare(resolve(HERE, "../..", see));
      const areas = new Map<string, number>();
      for (const { file, code } of sources) {
        if (bare(file) === component) continue;
        const count = usesIn(file, code, component);
        if (count === 0) continue;
        const area = areaOf(file);
        areas.set(area, (areas.get(area) ?? 0) + count);
      }
      const list = [...areas]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
      const total = list.reduce((sum, area) => sum + area.count, 0);
      return total > 0 ? [[page.path, { total, areas: list }] as const] : [];
    });
  return Object.fromEntries(found);
}

const ID = "virtual:docs-examples";
const RESOLVED = `\0${ID}`;

export function docsExamples(): Plugin {
  return {
    name: "kobble-docs-examples",
    resolveId: (id) => (id === ID ? RESOLVED : null),
    async load(id) {
      if (id !== RESOLVED) return null;
      const pages = designPages();
      for (const page of pages) this.addWatchFile(page.file);
      const source = moduleFor(pages, usageOf(pages));
      const built = await transformWithEsbuild(source, "docs-examples.tsx", {
        loader: "tsx",
        jsx: "automatic",
      });
      return { code: built.code, map: null };
    },
    handleHotUpdate({ file, server }) {
      if (!file.startsWith(join(DOCS, GUIDE))) return;
      const module = server.moduleGraph.getModuleById(RESOLVED);
      if (module) server.moduleGraph.invalidateModule(module);
      server.ws.send({ type: "full-reload" });
    },
  };
}
