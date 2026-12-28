// The last lines the apps the factory started for a step have written, so an
// agent can tell a slow start from a crash (wait-for.ts, step-tools.ts).

import { type Part, portOf } from "@software-factory/core";
import type { Launcher } from "@software-factory/launcher";

import { shortened } from "./screens-failed.ts";

// One app the factory started: where it answers and what it wrote last.
export type AppLines = {
  id: string;
  name: string;
  ports: number[];
  lines: string[];
};

// The apps of the step now: some may be started on request meanwhile.
export type Apps = () => AppLines[];

// What each part the launcher started wrote last.
export function writtenBy(
  launcher: Launcher,
  root: string,
  parts: Part[],
): AppLines[] {
  return parts.flatMap((part) => {
    const lines = launcher.written(part.id);
    if (!lines) return [];
    const port = portOf(part, parts, root);
    const ports = [
      ...(port === null ? [] : [port]),
      ...Object.values(part.extraPorts ?? {}),
    ];
    return [{ id: part.id, name: part.name, ports, lines }];
  });
}

export function linesOf(apps: AppLines[]): string {
  return apps
    .map(({ id, name, lines }) => {
      const said = shortened(lines).join("\n");
      return said
        ? `${name} (\`${id}\`) last wrote:\n\n\`\`\`\n${said}\n\`\`\``
        : `${name} (\`${id}\`) has written nothing.`;
    })
    .join("\n\n");
}

// The `app_log` tool's answer: all of them, or the one named.
export function appLog(apps: AppLines[], id?: string): string {
  if (apps.length === 0)
    return "The factory has started no app in this step, so there is nothing to read.";
  const wanted = id ? apps.filter((app) => app.id === id) : apps;
  if (wanted.length === 0)
    return `The factory started no app "${id ?? ""}" in this step. It started: ${apps.map((app) => app.id).join(", ")}.`;
  return linesOf(wanted);
}
