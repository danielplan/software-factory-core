// What the launcher's tests share: the pretend program, a free port and a
// part with the usual fields filled in.

import { createServer } from "node:net";
import { join } from "node:path";

import { partSchema, type Part } from "@software-factory/core";

export const FAKE = join(import.meta.dirname, "fake-program.ts");

export async function freePort(): Promise<number> {
  return await new Promise((resolve) => {
    const server = createServer();
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close(() => {
        resolve(port);
      });
    });
  });
}

export const part = (fields: Partial<Part> & { id: string }): Part =>
  partSchema.parse({
    name: fields.id,
    area: "products",
    does: "Something.",
    start: "auto",
    ...fields,
  });
