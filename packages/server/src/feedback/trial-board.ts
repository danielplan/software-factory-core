// The feedback board of a Kobble that runs only to be tried (the demo, a
// prototype, a copy): made up, kept on this computer in the factory's
// personal settings, so nothing tried there reaches the real board. The
// program that starts such a Kobble says so with KOBBLE_TRIAL; no setting of
// a factory can. When the made-up board cannot be read or written, sending
// is refused: there is no falling back to the real one.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

import { z } from "zod";

import type { CodeHost, HostIssue, HostIssues } from "../code-host.ts";
import { Refused } from "../refused.ts";

const issueSchema = z.object({
  number: z.number().int(),
  title: z.string(),
  body: z.string(),
  open: z.boolean(),
  labels: z.array(z.string()),
  at: z.string(),
  url: z.string(),
  by: z.string(),
  thumbs: z.number().int(),
});

// Links on the made-up board stay on the page they are clicked on.
const LINK = "#trial-board";

const BY = "trial";

const UNUSABLE =
  "The made-up feedback board of this trial cannot be used, so nothing was sent.";

// What whoever starts a trial Kobble adds to its settings.
export const TRIAL_ENV = { KOBBLE_TRIAL: "1" };

export const isTrial = (env: NodeJS.ProcessEnv = process.env): boolean =>
  Boolean(env.KOBBLE_TRIAL);

// The host with its issues and its sign-in made up; its releases are only
// read, so they stay.
export function trialHost(host: CodeHost, factory: string): CodeHost {
  return {
    ...host,
    issues: trialIssues(join(factory, "settings", "trial-board.json")),
    signedIn: () => Promise.resolve(BY),
  };
}

function read(file: string): HostIssue[] {
  if (!existsSync(file)) return [];
  return z.array(issueSchema).parse(JSON.parse(readFileSync(file, "utf8")));
}

// Does it, or refuses in plain words when the board's file is no use.
function onBoard<T>(act: () => T): Promise<T> {
  try {
    return Promise.resolve(act());
  } catch (error) {
    return Promise.reject(
      error instanceof Refused ? error : new Refused(UNUSABLE),
    );
  }
}

function write(file: string, issues: HostIssue[]): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(issues, null, 2)}\n`);
}

function trialIssues(file: string): HostIssues {
  return {
    url: LINK,
    search: (text) =>
      onBoard(() => read(file).filter((one) => one.body.includes(text))).catch(
        () => null,
      ),
    open: ({ title, body, labels }) =>
      onBoard(() => {
        const there = read(file);
        const number = Math.max(0, ...there.map((one) => one.number)) + 1;
        const issue: HostIssue = {
          number,
          title,
          body,
          labels,
          open: true,
          at: new Date().toISOString(),
          url: `${LINK}/${String(number)}`,
          by: BY,
          thumbs: 0,
        };
        write(file, [issue, ...there]);
        return issue;
      }),
    thumb: (number) =>
      onBoard(() => {
        const there = read(file);
        const found = there.find((one) => one.number === number);
        if (!found) throw new Refused("There is no such post on this board.");
        found.thumbs++;
        write(file, there);
      }),
  };
}
