// Throwaway test databases for an agent's step (card 804): Kobble starts one
// in a container, marks it as its own, and removes it when the step ends,
// however it ends; what a crash left is removed at the next start. Only
// containers with Kobble's mark are ever removed, so a database somebody
// works with is never touched. Agents never start or remove one themselves
// (core's command-rules.ts).

import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { hostname } from "node:os";

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { logEvent, whereOf } from "@software-factory/core";

import { z } from "zod";

import { passedOver } from "../../../log/passed-over.ts";
import { alive } from "../../../processes.ts";
import { toolAnswer } from "../../../mcp.ts";
import { DOCKER } from "../../../programs.ts";
import { type Database, type Kind } from "./database-kind.ts";

export type Docker = (
  args: string[],
  timeoutMs: number,
) => Promise<{ ok: boolean; out: string }>;

export const realDocker: Docker = (args, timeoutMs) =>
  new Promise((resolve) => {
    execFile(
      DOCKER,
      args,
      { timeout: timeoutMs, windowsHide: true },
      (error, stdout, stderr) => {
        resolve({ ok: !error, out: (error ? stderr : stdout).trim() });
      },
    );
  });

// Kobble's marks: what it removes, and for whom it was started.
const MARK = "kobble.test-database";
const SESSION = "kobble.session";
const HOST = "kobble.host";
const PID = "kobble.pid";

const ASK_MS = 20_000;
// The first start of a kind downloads its image.
const START_MS = 6 * 60_000;
const READY_MS = 90_000;
const PAUSE_MS = 500;

type How = {
  port: number;
  env: (password: string) => string[];
  // Ends well once the database answers over the network.
  ready: (password: string) => string[];
  address: (port: string, password: string) => string;
};

const HOW: Record<Kind, How> = {
  postgres: {
    port: 5432,
    env: (password) => [`POSTGRES_PASSWORD=${password}`],
    ready: () => ["pg_isready", "-h", "127.0.0.1", "-U", "postgres"],
    address: (port, password) =>
      `postgres://postgres:${password}@127.0.0.1:${port}/postgres`,
  },
  mysql: {
    port: 3306,
    env: (password) => [
      `MYSQL_ROOT_PASSWORD=${password}`,
      "MYSQL_DATABASE=test",
    ],
    ready: (password) => ["mysqladmin", "ping", "-h127.0.0.1", `-p${password}`],
    address: (port, password) =>
      `mysql://root:${password}@127.0.0.1:${port}/test`,
  },
  mariadb: {
    port: 3306,
    env: (password) => [
      `MARIADB_ROOT_PASSWORD=${password}`,
      "MARIADB_DATABASE=test",
    ],
    ready: (password) => [
      "mariadb-admin",
      "ping",
      "-h127.0.0.1",
      `-p${password}`,
    ],
    address: (port, password) =>
      `mysql://root:${password}@127.0.0.1:${port}/test`,
  },
  mongo: {
    port: 27017,
    env: () => [],
    ready: () => ["mongosh", "--quiet", "--eval", "db.runCommand({ping:1})"],
    address: (port) => `mongodb://127.0.0.1:${port}/test`,
  },
};

export type Started = { address: string; image: string } | { problem: string };

// The marked containers that match every filter.
async function marked(docker: Docker, filters: string[]): Promise<string[]> {
  const { ok, out } = await docker(
    [
      "ps",
      "--all",
      "--quiet",
      "--filter",
      `label=${MARK}`,
      ...filters.flatMap((one) => ["--filter", `label=${one}`]),
    ],
    ASK_MS,
  );
  return ok ? out.split("\n").filter(Boolean) : [];
}

// Removes a container with its data; says whether it went.
async function remove(docker: Docker, id: string): Promise<boolean> {
  return (await docker(["rm", "--force", "--volumes", id], ASK_MS)).ok;
}

export type TestDatabaseOptions = {
  copy: string;
  docker?: Docker;
  readyWithinMs?: number;
  wait?: (ms: number) => Promise<void>;
};

const pause = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

// The test databases of one step's session.
export class TestDatabases {
  private readonly session = randomUUID();
  private readonly options: TestDatabaseOptions;
  private closed = false;
  private starting: Promise<unknown> = Promise.resolve();
  private asked = false;
  // Why the last try to start one failed; null when it worked, or none was
  // asked for.
  private failed: string | null = null;

  constructor(options: TestDatabaseOptions) {
    this.options = options;
  }

  // Whether the step asked for one, and why it got none.
  outcome(): { asked: boolean; problem: string | null } {
    return { asked: this.asked, problem: this.failed };
  }

  async start(database: Database | { problem: string }): Promise<Started> {
    this.asked = true;
    const running =
      "problem" in database
        ? Promise.resolve<Started>(database)
        : this.run(database);
    this.starting = running;
    const result = await running;
    this.failed = "problem" in result ? result.problem : null;
    logEvent({
      what: "problem" in result ? "database.unavailable" : "database.started",
      why: "problem" in result ? result.problem : "a check asked for one",
      ...whereOf(this.options.copy),
    });
    return result;
  }

  private async run({ kind, image }: Database): Promise<Started> {
    const docker = this.options.docker ?? realDocker;
    const how = HOW[kind];
    if (!(await docker(["version", "--format", "ok"], ASK_MS)).ok)
      return { problem: "Docker is not installed or not running" };
    const password = randomUUID().replaceAll("-", "");
    const labels = [
      MARK,
      `${SESSION}=${this.session}`,
      `${HOST}=${hostname()}`,
      `${PID}=${String(process.pid)}`,
    ];
    const ran = await docker(
      [
        "run",
        "--detach",
        ...labels.flatMap((one) => ["--label", one]),
        ...how.env(password).flatMap((one) => ["--env", one]),
        "--publish",
        `127.0.0.1::${String(how.port)}`,
        image,
      ],
      START_MS,
    );
    if (!ran.ok) return this.givenUp(`the ${image} container did not start`);
    const id = ran.out.split("\n").at(-1) ?? "";
    if (!(await this.ready(docker, id, how.ready(password))))
      return this.givenUp(`the ${kind} database did not answer in time`);
    const port = /:(\d+)$/m.exec(
      (await docker(["port", id, `${String(how.port)}/tcp`], ASK_MS)).out,
    )?.[1];
    if (!port) return this.givenUp(`the ${kind} database has no port`);
    // The step ended while it started.
    if (this.closed) return this.givenUp("the step ended");
    return { address: how.address(port, password), image };
  }

  private async ready(
    docker: Docker,
    id: string,
    check: string[],
  ): Promise<boolean> {
    const until = Date.now() + (this.options.readyWithinMs ?? READY_MS);
    do {
      if (this.closed) return false;
      if ((await docker(["exec", id, ...check], ASK_MS)).ok) return true;
      await (this.options.wait ?? pause)(PAUSE_MS);
    } while (Date.now() < until);
    return false;
  }

  // What a failed start left is removed at once.
  private async givenUp(problem: string): Promise<{ problem: string }> {
    await this.removeAll("it could not be used");
    return { problem };
  }

  private async removeAll(why: string): Promise<void> {
    const docker = this.options.docker ?? realDocker;
    for (const id of await marked(docker, [`${SESSION}=${this.session}`]))
      if (await remove(docker, id))
        logEvent({
          what: "database.removed",
          why,
          ...whereOf(this.options.copy),
        });
  }

  // The step ends, however it ended: what it was given goes.
  async close(): Promise<void> {
    this.closed = true;
    if (!this.asked) return;
    await this.starting;
    await this.removeAll("its step ended");
  }
}

// What a Kobble that crashed or was stopped left on this computer: marked
// containers whose Kobble runs no more. Says how many went.
export async function sweepTestDatabases(
  docker: Docker = realDocker,
  running: (pid: number) => boolean = alive,
): Promise<number> {
  const here = await marked(docker, [`${HOST}=${hostname()}`]);
  let gone = 0;
  for (const id of here) {
    const read = await docker(
      ["inspect", "--format", `{{index .Config.Labels "${PID}"}}`, id],
      ASK_MS,
    );
    const pid = Number(read.out);
    if (!read.ok || !pid || running(pid)) continue;
    if (!(await remove(docker, id))) continue;
    gone += 1;
    logEvent({
      what: "database.removed",
      why: "the Kobble that started it ended before removing it",
    });
  }
  return gone;
}

// The same at a factory's start, which waits for nothing.
export function sweepLeftDatabases(): void {
  void sweepTestDatabases().catch(
    passedOver("Left-over test databases could not be removed"),
  );
}

// The step's `test_database` tool, when the project uses a database.
const DATABASE_ABOUT = [
  "Starts a throwaway test database of the kind the project uses, for a check that needs one, and says how to reach it.",
  "Kobble removes it when your step ends. Never start or remove a database container yourself.",
  "When it cannot start one, test another way.",
].join(" ");

export function databases(
  tools: McpServer,
  {
    databaseOf,
  }: { databaseOf?: (product?: string) => Database | { problem: string } },
  given: TestDatabases,
): void {
  if (!databaseOf) return;
  tools.registerTool(
    "test_database",
    {
      description: DATABASE_ABOUT,
      inputSchema: {
        product: z
          .string()
          .optional()
          .describe(
            "The product's id, when the project's products use different databases.",
          ),
      },
    },
    (args) =>
      toolAnswer(async () => {
        const got = await given.start(databaseOf(args.product));
        return "problem" in got
          ? `No test database could be started: ${got.problem}. Test another way, and say on the card's page what was checked without a database. Kobble adds the line that the database part was not tested.`
          : `A new, empty ${got.image} database answers at ${got.address}\nGive that address to the command that needs it, in the environment variable the project reads (such as DATABASE_URL). Kobble removes the database when your step ends.`;
      }),
  );
}
