// Which database a project uses, read from its own setup and never guessed:
// the images its compose files name, in the copy's top folder and in each
// product's folders. Only the official images of the kinds Kobble can start,
// so nothing else a project names is ever run.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { parse } from "yaml";

import { passedOver } from "../../../log/passed-over.ts";

export type Kind = "postgres" | "mysql" | "mariadb" | "mongo";

export type Database = { kind: Kind; image: string };

const COMPOSE = [
  "compose.yaml",
  "compose.yml",
  "docker-compose.yaml",
  "docker-compose.yml",
];

const OFFICIAL =
  /^(?:docker\.io\/)?(?:library\/)?(postgres|mysql|mariadb|mongo)(?::[\w.-]+)?$/;

// The images one compose file names; none when it cannot be read.
function imagesIn(file: string): string[] {
  try {
    const read = parse(readFileSync(file, "utf8")) as {
      services?: Record<string, { image?: unknown } | null>;
    } | null;
    return Object.values(read?.services ?? {}).flatMap((service) =>
      typeof service?.image === "string" ? [service.image] : [],
    );
  } catch (error) {
    passedOver("A compose file could not be read")(error);
    return [];
  }
}

// The database the project says it uses, or why that cannot be told.
export function databaseOf(folders: string[]): Database | { problem: string } {
  const files = [...new Set(folders)].flatMap((folder) =>
    COMPOSE.map((name) => join(folder, name)).filter((file) =>
      existsSync(file),
    ),
  );
  const found = new Map<string, Database>();
  for (const image of files.flatMap(imagesIn)) {
    const kind = OFFICIAL.exec(image)?.[1] as Kind | undefined;
    if (kind) found.set(image, { kind, image });
  }
  const [one, ...more] = [...found.values()];
  if (!one)
    return {
      problem:
        "the project does not say which database it uses (no compose file with a PostgreSQL, MySQL, MariaDB or MongoDB image)",
    };
  if (more.length > 0)
    return {
      problem: `the project names more than one database (${[one, ...more].map((each) => each.image).join(", ")})`,
    };
  return one;
}
