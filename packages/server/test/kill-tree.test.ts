// A program that does not answer is ended with everything it started, also
// what it put in a process group of its own, as a browser's server does.

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { test } from "node:test";

import { alive, killTree } from "../src/processes.ts";
import { waitTime } from "./waiting.ts";

const DEAF = 'process.on("SIGTERM", () => {}); setInterval(() => {}, 1000);';

test(
  "killTree ends a program that ignores being asked, and what it started",
  { skip: process.platform === "win32" },
  async () => {
    const parent = spawn(
      process.execPath,
      [
        "-e",
        `${DEAF} const { pid } = require("node:child_process").spawn(process.execPath, ["-e", ${JSON.stringify(DEAF)}], { detached: true, stdio: "ignore" }); console.log(pid);`,
      ],
      { stdio: ["ignore", "pipe", "ignore"] },
    );
    const [said] = (await once(parent.stdout, "data")) as [Buffer];
    const child = Number(said.toString());
    const ended = once(parent, "exit");
    await killTree(parent.pid ?? 0);
    await ended;
    // Its parent gone, the system takes it away a moment later.
    for (const inTime = waitTime(); inTime() && alive(child);)
      await new Promise((resolve) => setTimeout(resolve, 100));
    assert.ok(!alive(child));
  },
);
