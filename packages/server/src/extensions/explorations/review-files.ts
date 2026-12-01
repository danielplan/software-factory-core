// Where the reviewers' looks are kept: beside an exploration's board
// (reviews.json), and what they learned about the team for the whole
// factory (kobble/reviewers/learned.json). Written whole each time, through
// a file beside it, so a half-written file is never read.

import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

import {
  type KobbleStore,
  type Learned,
  learnedSchema,
  type Reviews,
  reviewsSchema,
} from "@software-factory/core";
import { z } from "zod";

import { Refused } from "../../refused.ts";

const reviewsFile = (store: KobbleStore, id: string) =>
  join(store.root, "explorations", id, "reviews.json");
const learnedFile = (store: KobbleStore) =>
  join(store.root, "reviewers", "learned.json");

// What the reviewers said about an exploration; none before one looked,
// or when the file cannot be read.
export function reviewsOf(store: KobbleStore, id: string): Reviews {
  return readOr(reviewsFile(store, id), reviewsSchema, { reviews: [] });
}

export function saveReviews(
  store: KobbleStore,
  id: string,
  reviews: Reviews,
): Reviews {
  if (!store.get("explorations", id))
    throw new Refused(`There is no exploration “${id}”.`);
  return write(reviewsFile(store, id), reviewsSchema, reviews, "reviews.json");
}

// What the reviewers learned about the team, for every exploration.
export function learnedOf(store: KobbleStore): Learned {
  return readOr(learnedFile(store), learnedSchema, { lines: [] });
}

export function saveLearned(store: KobbleStore, learned: Learned): Learned {
  return write(
    learnedFile(store),
    learnedSchema,
    learned,
    "What the reviewers learned",
  );
}

function readOr<T>(file: string, schema: z.ZodType<T>, none: T): T {
  if (!existsSync(file)) return none;
  try {
    const parsed = schema.safeParse(JSON.parse(readFileSync(file, "utf8")));
    return parsed.success ? parsed.data : none;
  } catch {
    return none;
  }
}

function write<T>(
  file: string,
  schema: z.ZodType<T>,
  data: T,
  name: string,
): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success)
    throw new Refused(`${name} does not fit: ${z.prettifyError(parsed.error)}`);
  mkdirSync(dirname(file), { recursive: true });
  const temporary = `${file}.${String(process.pid)}.tmp`;
  writeFileSync(temporary, `${JSON.stringify(parsed.data, null, 2)}\n`);
  renameSync(temporary, file);
  return parsed.data;
}
