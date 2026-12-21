import assert from "node:assert/strict";
import { test } from "node:test";

import type { Post } from "../src/feedback/board.ts";
import { kobbleSender } from "../src/feedback/sender.ts";

const input = {
  kind: "bug" as const,
  title: "The builder stops on a whole answer",
  what: "Acme's copy refused it, key sk-ant-REDACTED",
  expected: "",
};

function board() {
  const sent: string[] = [];
  return {
    sent,
    posts: () => Promise.resolve([] as Post[]),
    thumb: () => Promise.resolve(),
    send: (_kind: string, title: string, body: string) => {
      sent.push(`${title}\n${body}`);
      return Promise.resolve({
        number: 3,
        url: "https://board/3",
        title,
      } as Post);
    },
  };
}

const words = () => ({ names: ["Acme"], paths: [] });

test("the factory's own report is sent with private words taken out, only while sending is on", async () => {
  const on = board();
  const send = kobbleSender({
    board: on,
    words,
    version: "1.0.0",
    byItself: () => true,
  });
  assert.equal(await send(input), "https://board/3");
  assert.doesNotMatch(on.sent[0] ?? "", /Acme|sk-ant/);
  assert.match(on.sent[0] ?? "", /Sent by the factory\./);

  const off = board();
  const quiet = kobbleSender({
    board: off,
    words,
    version: "1.0.0",
    byItself: () => false,
  });
  assert.equal(await quiet(input), null);
  assert.deepEqual(off.sent, []);
});
