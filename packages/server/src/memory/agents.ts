// The memory reaches every agent here, in one place: each turn of each
// Claude Code or Codex session in a folder with a memory gets it
// (block.ts), again only once it changed. And what an agent that only reads
// is given to write it.

import { join } from "node:path";

import type { Claude, RunOptions } from "@software-factory/core";

import { memoryBlock } from "./block.ts";
import { designPagesOf, hasMemory, MEMORY_PATH } from "./files.ts";

function told(sent: Map<string, string>, options: RunOptions): RunOptions {
  const inFull = options.tools !== undefined && !options.tools.includes("Read");
  const block = memoryBlock(options.cwd, { inFull });
  if (block === null) return options;
  const id = options.session?.id;
  // A conversation that goes on has it, unless it changed since.
  if (id && options.session?.resume && sent.get(id) === block) return options;
  if (id) sent.set(id, block);
  return { ...options, prompt: `${options.prompt}\n\n${block}` };
}

export function withMemory<T extends Claude>(claude: T): T {
  const sent = new Map<string, string>();
  return new Proxy(claude, {
    get(target, key) {
      if (key === "run")
        return (options: RunOptions) => target.run(told(sent, options));
      const value: unknown = Reflect.get(target, key);
      return typeof value === "function"
        ? (value.bind(target) as unknown)
        : value;
    },
  });
}

// An agent's rights with the memory and the design pages to write, for one
// that only reads; as they were where there is no memory.
export function writingMemory<
  T extends { tools?: string[]; writable?: string[] },
>(project: string, rights: T): T {
  if (!hasMemory(project)) return rights;
  const places = [MEMORY_PATH, ...designPagesOf(project)].map((path) =>
    join(project, path),
  );
  return {
    ...rights,
    tools: [...new Set([...(rights.tools ?? []), "Edit", "Write"])],
    writable: [...(rights.writable ?? []), ...places],
  };
}
