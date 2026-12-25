// Links and anchors: every local link and #anchor in the Markdown points at a
// file or heading that exists (remark-validate-links), and every path written
// in backticks exists (paths.ts). Neither is asked of history (runs, change
// logs, sources). The pages are processed together, the way
// remark's command line does it (unified-engine), so links between pages and
// headings in other pages are checked too.

import { join, relative, resolve } from "node:path";
import { Writable } from "node:stream";
import { remark } from "remark";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkValidateLinks from "remark-validate-links";
import { engine, type Preset } from "unified-engine";
import type { VFile } from "vfile";

import { type PathsSettings, remarkExistingPaths } from "./paths.ts";
import type { Problem } from "./problem.ts";

// Remark's own report is not printed: the problems are returned instead.
const silent = () =>
  new Writable({
    write: (_chunk, _encoding, done) => {
      done();
    },
  });

// The plugins, given to the engine (not to the processor) so
// remark-validate-links sees every page at once. unified-engine's types accept
// only plugins without required options, though it passes them at run time.
function pluginsFor(settings: PathsSettings): Preset["plugins"] {
  return [
    [remarkFrontmatter],
    [remarkGfm],
    // Links to pages on GitHub are not checked as local files.
    [remarkValidateLinks, { repository: false }],
    [remarkExistingPaths, settings],
  ] as Preset["plugins"];
}

export async function checkLinks(
  pages: string[],
  settings: PathsSettings,
): Promise<Problem[]> {
  if (pages.length === 0) return [];
  const files = await new Promise<VFile[]>((done, fail) => {
    engine(
      {
        processor: remark,
        cwd: settings.root,
        files: pages.map((page) => join(settings.root, page)),
        extensions: ["md"],
        plugins: pluginsFor(settings),
        detectConfig: false,
        detectIgnore: false,
        out: false,
        output: false,
        quiet: true,
        color: false,
        streamError: silent(),
      },
      (error, _code, context) => {
        if (error) fail(error);
        else done(context?.files ?? []);
      },
    );
  });
  return files.flatMap((file) => {
    const page = relative(
      settings.root,
      resolve(file.cwd, file.path),
    ).replaceAll("\\", "/");
    // History is not rewritten when a page it links to is taken away.
    const history = settings.history.some((pattern) => pattern.test(page));
    return file.messages
      .filter(
        (message) =>
          !history || !message.source?.startsWith("remark-validate-links"),
      )
      .map((message) => ({
        file: page,
        ...(message.line ? { line: message.line } : {}),
        message: message.reason,
      }));
  });
}
