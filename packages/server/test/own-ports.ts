// A block of a hundred ports for a test whose server needs its port named
// beforehand. Below the factory's copies (from 20000) and below the range the
// system hands out by itself (from 32768), so no other program is given one
// of them by chance.

import { createServer } from "node:net";

// The ports within a block that the tests listen on.
const USED = [0, 1, 2, 10, 50, 70, 71, 72, 98, 99];

const free = (port: number) =>
  new Promise<boolean>((done) => {
    const server = createServer();
    server.once("error", () => {
      done(false);
    });
    server.listen(port, "127.0.0.1", () => {
      server.close(() => {
        done(true);
      });
    });
  });

// The first port of a free block, starting at one of this process's own so
// that test runs side by side look in different places.
export async function ownPorts(): Promise<number> {
  for (let tried = 0; tried < 100; tried += 1) {
    const first = 10_000 + ((process.pid + tried) % 100) * 100;
    const answers = await Promise.all(USED.map((one) => free(first + one)));
    if (answers.every(Boolean)) return first;
  }
  throw new Error("No free block of ports between 10000 and 19999.");
}
