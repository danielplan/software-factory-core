// The GitHub CLI on this computer, which keeps its own sign-in. Only the
// GitHub add-on runs it (its board, its code host with the issues the
// feedback board is on, its live events); the core reaches GitHub through
// the code host and the setup plug (decision 0032).

import { spawn } from "node:child_process";

import { GH } from "./programs.ts";
import { OverLimit, Refused, Slow } from "./refused.ts";

// One run of the GitHub CLI: its exit code and what it wrote; late when
// it was stopped for not answering in time.
export type Ran = { code: number; out: string; err: string; late?: boolean };

// Running the CLI: to its end, or as it goes (sign-in, which waits for the
// browser), with its lines and a way to answer it.
export type Cli = {
  run: (args: string[]) => Promise<Ran>;
  start: (
    args: string[],
    onLine: (line: string) => void,
  ) => {
    answer: (text: string) => void;
    done: Promise<number>;
    // Ends a program that keeps running (gh webhook forward).
    stop?: () => void;
  };
};

// What the CLI wrote, or, when it failed, why, refused in its words. When
// GitHub says the account used up what it may ask for now (the hourly
// limit, or too many questions at once), it is OverLimit: asking again
// at once only keeps the limit closed. When it did not answer in time, it
// is Slow: asking again a little later usually works.
export function answer(ran: Ran): string {
  if (ran.code === 0) return ran.out;
  const why = ran.err.trim() || ran.out.trim() || "GitHub did not answer.";
  if (ran.late) throw new Slow(why);
  if (overLimit(why)) throw new OverLimit(why);
  throw new Refused(why);
}

// GitHub's words for a limit reached: the hourly one (REST or GraphQL) or
// the one for too many questions in a short time.
const LIMIT_WORDS =
  /rate limit (already )?exceeded|secondary rate limit|graphql_rate_limit|abuse detection/i;

export function overLimit(text: string): boolean {
  return LIMIT_WORDS.test(text);
}

// The owner of a repository named "owner/name".
export function ownerOf(repository: string): string {
  return repository.split("/")[0] ?? "";
}

// How long one answer from GitHub may take before the factory gives up on
// it, so a stuck network or sign-in never hangs a command.
const ANSWER_WITHIN = 60_000;

// The GitHub CLI on this computer.
export function realCli(within = ANSWER_WITHIN): Cli {
  return {
    run: (args) =>
      new Promise((resolve, reject) => {
        const child = spawn(GH, args, { stdio: ["ignore", "pipe", "pipe"] });
        let out = "";
        let err = "";
        let stopped = false;
        const late = setTimeout(() => {
          stopped = true;
          child.kill();
          err = `GitHub didn't answer within ${String(within / 1000)} seconds: check the connection and try again.`;
        }, within);
        child.stdout.on("data", (chunk: Buffer) => (out += chunk.toString()));
        child.stderr.on("data", (chunk: Buffer) => (err += chunk.toString()));
        child.on("error", (error) => {
          clearTimeout(late);
          reject(error);
        });
        child.on("close", (code) => {
          clearTimeout(late);
          resolve({
            code: stopped ? 1 : (code ?? 1),
            out,
            err,
            ...(stopped ? { late: true } : {}),
          });
        });
      }),
    start: (args, onLine) => {
      const child = spawn(GH, args, { stdio: ["pipe", "pipe", "pipe"] });
      const read = (chunk: Buffer) => {
        for (const line of chunk.toString().split("\n")) onLine(line);
      };
      child.stdout.on("data", read);
      child.stderr.on("data", read);
      return {
        answer: (text) => child.stdin.write(text),
        stop: () => child.kill("SIGINT"),
        done: new Promise((resolve) => {
          child.on("error", () => {
            resolve(1);
          });
          child.on("close", (code) => {
            resolve(code ?? 1);
          });
        }),
      };
    },
  };
}
