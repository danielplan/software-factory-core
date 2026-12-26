// A prototype's mocks, as files in its copy: `prototype-mocks/*.mjs`, one for
// each request the real backend does not know yet, or each thing that stays
// made up. They are committed with each version, so going back brings the
// right ones back. Each exports `{ name, request?, takes?, gives?, notYet?,
// answer? }`; without `answer` it only marks what is mocked elsewhere.

import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import type { MockList } from "../mock-list.ts";

export const MOCKS_FOLDER = "prototype-mocks";

export type Answered = { status?: number; body?: unknown };

export type Asked = {
  params: Record<string, string>;
  query: Record<string, string>;
  body: unknown;
  headers: Record<string, string | string[] | undefined>;
  // What the mocks keep between requests; a change to it is saved.
  memory: Record<string, unknown>;
  // The real backend's answer to the same request.
  real: () => Promise<{ status: number; body: unknown }>;
};

export type Mock = {
  file: string;
  name: string;
  method?: string;
  path?: string;
  takes?: string;
  gives?: string;
  notYet?: string;
  answer?: (asked: Asked) => Answered | Promise<Answered>;
};

// The mock files, in the order of their names; none without the folder.
function filesIn(folder: string): string[] {
  try {
    return readdirSync(folder)
      .filter((name) => name.endsWith(".mjs"))
      .sort((a, b) => a.localeCompare(b));
  } catch {
    return [];
  }
}

// The mock files of a copy, by name: what is still to be built for real.
export function mocksLeft(copy: string): string[] {
  return filesIn(join(copy, MOCKS_FOLDER)).map(
    (file) => `${MOCKS_FOLDER}/${file}`,
  );
}

// Changes when a mock is added, taken away or written.
export function signatureOf(folder: string): string {
  return filesIn(folder)
    .map((name) => {
      const at = statSync(join(folder, name), { throwIfNoEntry: false });
      return `${name}:${String(at?.mtimeMs ?? 0)}:${String(at?.size ?? 0)}`;
    })
    .join("|");
}

const words = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

function mockOf(file: string, given: unknown): Mock {
  const one = (given ?? {}) as Record<string, unknown>;
  const [method, path] = (words(one.request) ?? "").split(/\s+/);
  const takes = words(one.takes);
  const gives = words(one.gives);
  const notYet = words(one.notYet);
  return {
    file,
    name: words(one.name) ?? file,
    ...(method && path ? { method: method.toUpperCase(), path } : {}),
    ...(takes ? { takes } : {}),
    ...(gives ? { gives } : {}),
    ...(notYet ? { notYet } : {}),
    ...(typeof one.answer === "function"
      ? { answer: one.answer as NonNullable<Mock["answer"]> }
      : {}),
  };
}

// Every mock of the folder, read as it is now. One that cannot be read is
// kept by its file's name, so none goes missing from the list.
export async function loadMocks(folder: string): Promise<Mock[]> {
  return Promise.all(
    filesIn(folder).map(async (file) => {
      const path = join(folder, file);
      try {
        const at = statSync(path).mtimeMs;
        const module = (await import(
          `${pathToFileURL(path).href}?at=${String(at)}`
        )) as { default?: unknown };
        return mockOf(file, module.default);
      } catch {
        return { file, name: file };
      }
    }),
  );
}

export function entryOf(mock: Mock): MockList["list"][number] {
  let kind: MockList["list"][number]["kind"] = "outside";
  if (mock.method)
    kind = ["GET", "HEAD"].includes(mock.method) ? "read" : "write";
  return {
    name: mock.name,
    kind,
    ...(mock.notYet ? { notYet: mock.notYet } : {}),
  };
}

export async function listMocks(folder: string): Promise<MockList["list"]> {
  return (await loadMocks(folder)).map(entryOf);
}
