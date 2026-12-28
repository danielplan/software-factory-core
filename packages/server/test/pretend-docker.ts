// A pretend Docker for the test databases: the containers it "runs", with
// their labels, and what it was asked.

import type { Docker } from "../src/extensions/factory/builder/test-database.ts";

export type Container = {
  id: string;
  labels: Record<string, string>;
  args: string[];
};

export function pretendDocker({
  installed = true,
  answers = true,
  containers = [] as Container[],
} = {}) {
  const asked: string[][] = [];
  let count = 0;
  const labelsOf = (args: string[]) =>
    Object.fromEntries(
      args.flatMap((arg, at) => {
        if (args[at - 1] !== "--label") return [];
        const [key = "", value = ""] = arg.split("=");
        return [[key, value]];
      }),
    );
  const matching = (args: string[]) => {
    const wanted = args.flatMap((arg, at) =>
      args[at - 1] === "--filter" ? [arg.replace("label=", "")] : [],
    );
    return containers.filter((one) =>
      wanted.every((filter) => {
        const [key = "", value] = filter.split("=");
        return (
          key in one.labels &&
          (value === undefined || one.labels[key] === value)
        );
      }),
    );
  };
  const answer: Record<string, (args: string[]) => string | null> = {
    version: () => (installed ? "ok" : null),
    run: (args) => {
      const id = `made-${String(++count)}`;
      containers.push({ id, labels: labelsOf(args), args });
      return id;
    },
    exec: () => (answers ? "accepting connections" : null),
    port: () => "127.0.0.1:49153",
    ps: (args) =>
      matching(args)
        .map((one) => one.id)
        .join("\n"),
    inspect: (args) =>
      containers.find((one) => one.id === args.at(-1))?.labels["kobble.pid"] ??
      null,
    rm: (args) => {
      const at = containers.findIndex((one) => one.id === args.at(-1));
      if (at >= 0) containers.splice(at, 1);
      return at >= 0 ? "" : null;
    },
  };
  const docker: Docker = (args) => {
    asked.push(args);
    const out = answer[args[0] ?? ""]?.(args) ?? null;
    return Promise.resolve({ ok: out !== null, out: out ?? "" });
  };
  return { docker, containers, asked };
}
