import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ComponentType, createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { I18nextProvider } from "react-i18next";
import ts from "typescript";
import { createServer, type ViteDevServer } from "vite";

import {
  designPages,
  docsExamples,
  GUIDE,
  moduleFor,
} from "../docs-examples.ts";
import { linkOf } from "../src/lib/docs.ts";
import { examplesIn } from "../src/lib/docs-blocks.ts";

// The design guide draws real parts: every page of it has its examples, and
// an example that no longer fits a part fails here.

const DASHBOARD = fileURLToPath(new URL("..", import.meta.url));
const DOCS = resolve(DASHBOARD, "../../docs");
const PARTS = ["components", "patterns", "foundations"].map(
  (folder) => `${GUIDE}/${folder}/`,
);

const pages = designPages();
const drawn = pages.filter((page) =>
  PARTS.some((folder) => page.path.startsWith(folder)),
);

test("every component, pattern and foundation is drawn, good and not", () => {
  assert.ok(drawn.length >= 22, String(drawn.length));
  for (const page of drawn) {
    const kinds = new Set(examplesIn(page.markdown).map((one) => one.kind));
    for (const kind of ["example", "good", "not"] as const)
      assert.ok(kinds.has(kind), `${page.path} has no ${kind} example`);
  }
});

// What TypeScript says of the examples' module, checked as a file of the page.
function problemsOf(source: string): string[] {
  const read = ts.readConfigFile(join(DASHBOARD, "tsconfig.json"), (path) =>
    readFileSync(path, "utf8"),
  );
  const { options } = ts.parseJsonConfigFileContent(
    read.config,
    ts.sys,
    DASHBOARD,
  );
  const file = join(DASHBOARD, "src/app/docs-examples-check.tsx");
  const host = ts.createCompilerHost(options);
  const getSourceFile = host.getSourceFile.bind(host);
  const fileExists = host.fileExists.bind(host);
  host.fileExists = (name) => name === file || fileExists(name);
  host.getSourceFile = (name, version, ...rest) =>
    name === file
      ? ts.createSourceFile(name, source, version, true, ts.ScriptKind.TSX)
      : getSourceFile(name, version, ...rest);
  const types = join(DASHBOARD, "src/virtual-docs.d.ts");
  const program = ts.createProgram([file, types], options, host);
  const made = program.getSourceFile(file);
  assert.ok(made);
  return [
    ...program.getSyntacticDiagnostics(made),
    ...program.getSemanticDiagnostics(made),
  ].map((one) => {
    const at = one.file?.getLineAndCharacterOfPosition(one.start ?? 0);
    const line = source.split("\n")[at?.line ?? 0] ?? "";
    return `${ts.flattenDiagnosticMessageText(one.messageText, " ")} in: ${line}`;
  });
}

test("every example fits the parts it is made of", () => {
  assert.deepEqual(problemsOf(moduleFor(pages)), []);
});

test("an example that no longer fits its part is found", () => {
  const broken = [
    {
      path: `${GUIDE}/components/x`,
      file: "x.md",
      markdown:
        '```tsx example: Old\n<Button variant="outline" />\n```\n\n```tsx example: Older\n<Button size="pill" />\n```\n\n```tsx not: Gone\n<NoSuchPart />\n```\n',
    },
  ];
  assert.equal(problemsOf(moduleFor(broken)).length >= 3, true);
});

let vite: ViteDevServer;

before(async () => {
  vite = await createServer({
    configFile: false,
    root: DASHBOARD,
    plugins: [docsExamples()],
    resolve: { alias: { "@": join(DASHBOARD, "src") } },
    appType: "custom",
    logLevel: "silent",
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
});

after(async () => {
  await vite.close();
});

test("every example draws", async () => {
  const made = await vite.ssrLoadModule("virtual:docs-examples");
  const words = await vite.ssrLoadModule("/src/i18n/messages.ts");
  const examples = made.examples as Record<string, ComponentType>;
  for (const page of pages)
    for (const { code } of examplesIn(page.markdown)) {
      const Part = examples[code];
      assert.ok(Part, `${page.path}: not built in\n${code}`);
      const html = renderToStaticMarkup(
        createElement(I18nextProvider, {
          i18n: words.i18n as never,
          children: createElement(QueryClientProvider, {
            client: new QueryClient(),
            children: createElement(Part),
          }),
        }),
      );
      assert.ok(html.length > 0, `${page.path}: draws nothing\n${code}`);
    }
  const usage = made.usage as Record<string, { total: number }>;
  assert.ok((usage[`${GUIDE}/components/button`]?.total ?? 0) > 50);
});

function markdownIn(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return markdownIn(path);
    return path.endsWith(".md") ? [path] : [];
  });
}

test("every link between Kobble's docs leads to a page", () => {
  const files = markdownIn(DOCS);
  const rows = files.map((file) => ({
    path: relative(DOCS, file).split(sep).join("/").replace(/\.md$/, ""),
    file,
  }));
  const known = rows.map(({ path }) => ({
    path,
    part: "built" as const,
    title: path,
    name: null,
    about: "",
    use: null,
    lead: null,
    status: null,
    date: null,
    samples: [],
    order: 0,
  }));
  const dead = rows.flatMap(({ path, file }) => {
    const text = readFileSync(file, "utf8").replaceAll(/```[\s\S]*?```/g, "");
    const links = [...text.matchAll(/\]\(([^)\s]+\.md)(#[^)\s]*)?\)/g)];
    return links.flatMap(([, href = ""]) => {
      const at = resolve(dirname(file), href);
      const inside = at.startsWith(DOCS + sep) && !/^https?:/.test(href);
      const leads = linkOf(path, href, known) !== null && existsSync(at);
      return inside && !leads ? [`${path}: ${href}`] : [];
    });
  });
  assert.deepEqual(dead, []);
});
