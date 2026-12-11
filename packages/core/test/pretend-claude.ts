// A pretend Claude Code for the warm conversation's tests (warm.ts).

import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";

// A pretend Claude Code process: reads turns from stdin, answers each with a
// few words streamed, then a result. "(stop)" in a turn makes it exit;
// "(hold)" makes it wait for the next message, then answer both at once.
export function pretendClaude() {
  const outs: PassThrough[] = [];
  const started: {
    args: string[];
    cwd: string;
    turns: string[];
    killed: boolean;
  }[] = [];
  const start = (_executable: string, args: string[], cwd: string) => {
    const stdin = new PassThrough();
    const stdout = new PassThrough();
    const child = Object.assign(new EventEmitter(), {
      stdin,
      stdout,
      stderr: new PassThrough(),
      kill() {
        record.killed = true;
        stdout.end();
        setImmediate(() => child.emit("close", null));
        return true;
      },
    });
    const record = { args, cwd, turns: [] as string[], killed: false };
    started.push(record);
    outs.push(stdout);
    let buffer = "";
    stdin.on("data", (chunk: Buffer) => {
      buffer += chunk.toString();
      for (let at; (at = buffer.indexOf("\n")) !== -1;) {
        const turn = JSON.parse(buffer.slice(0, at)) as {
          message: { content: string };
        };
        buffer = buffer.slice(at + 1);
        record.turns.push(turn.message.content);
        if (turn.message.content.includes("(stop)")) {
          child.kill();
          continue;
        }
        if (turn.message.content.includes("(hold)")) continue;
        const words = ["Sure,", "number", String(record.turns.length)];
        const send = (event: object) =>
          stdout.write(`${JSON.stringify(event)}\n`);
        send({ type: "stream_event", event: { type: "message_start" } });
        if (turn.message.content.includes("(think)"))
          for (const thought of ["What is asked?", "Two ways."])
            send({
              type: "stream_event",
              event: { delta: { type: "thinking_delta", thinking: thought } },
            });
        for (const word of words)
          send({
            type: "stream_event",
            event: { delta: { type: "text_delta", text: `${word} ` } },
          });
        send({
          type: "result",
          result: words.join(" "),
          session_id: args[args.indexOf("--session-id") + 1] || "resumed",
        });
      }
    });
    return child;
  };
  // Claude Code starting a turn of its own (something it left running
  // ended), in the process started `at`.
  const wake = (at: number) =>
    outs[at]?.write(`${JSON.stringify({ type: "system", subtype: "init" })}\n`);
  // Claude Code going on with its work after its answer.
  const work = (at: number) =>
    outs[at]?.write(
      `${JSON.stringify({ type: "assistant", message: { content: [] } })}\n`,
    );
  return { started, start, wake, work };
}

export const base = {
  cwd: "/work/setup",
  readOnly: true,
  tools: ["Read", "Grep", "Glob"],
  model: "sonnet",
  onActivity: () => {},
};
