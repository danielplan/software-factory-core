// What the launcher's tests share: the pretend program, a free port and a
// part with the usual fields filled in.

import { join } from "node:path";

import { partSchema, type Part } from "@software-factory/core";

import { freePort } from "./waiting.ts";

export { freePort };

export const FAKE = join(import.meta.dirname, "fake-program.ts");

export const part = (fields: Partial<Part> & { id: string }): Part =>
  partSchema.parse({
    name: fields.id,
    area: "products",
    does: "Something.",
    start: "auto",
    ...fields,
  });
