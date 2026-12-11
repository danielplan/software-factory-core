import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { type Host, serverCommand } from "../src/server-service/command.ts";
import type { Ran } from "../src/server-service/needs.ts";
import {
  envText,
  serviceName,
  unitText,
} from "../src/server-service/service-file.ts";

// software-factory server: the factory as a systemd user service on a
// Linux server, installed only once the server has what it needs.

function place(signedIn = true) {
  const home = mkdtempSync(join(tmpdir(), "home-"));
  const project = join(home, "Santa Shop");
  mkdirSync(join(project, "factory"), { recursive: true });
  writeFileSync(join(project, "factory", "factory.json"), "{}");
  mkdirSync(join(project, "node_modules", ".bin"), { recursive: true });
  writeFileSync(join(project, "node_modules", ".bin", "software-factory"), "");
  mkdirSync(join(home, ".cache", "ms-playwright", "chromium-1200"), {
    recursive: true,
  });
  if (signedIn) {
    mkdirSync(join(home, ".claude"));
    writeFileSync(join(home, ".claude", ".credentials.json"), "{}");
  }
  return { home, project };
}

function host(home: string, answers: Record<string, Ran> = {}) {
  const ran: string[] = [];
  const followed: string[] = [];
  const pretend: Host = {
    run: (command, args) => {
      const line = `${command} ${args.join(" ")}`;
      ran.push(line);
      return answers[line] ?? { code: 0, out: "" };
    },
    follow: (command, args) => {
      followed.push(`${command} ${args.join(" ")}`);
      return 0;
    },
    platform: "linux",
    env: { PATH: "/home/f/.local/bin:/usr/bin", GH_TOKEN: "gh-1" },
    home,
    user: "factory",
    node: "24.3.0",
    nodePath: "/usr/bin/node",
    self: "/elsewhere/software-factory",
  };
  return { pretend, ran, followed };
}

function said() {
  const lines: string[] = [];
  return { lines, out: (line: string) => lines.push(line) };
}

test("the service's files: its name from the folder, started only here, again when it stops", () => {
  assert.equal(serviceName("/srv/Santa Shop"), "software-factory-santa-shop");
  assert.equal(serviceName("/srv/__"), "software-factory-project");
  const unit = unitText({
    project: "/srv/Santa Shop",
    port: 4400,
    node: "/usr/bin/node",
    bin: "/srv/Santa Shop/node_modules/.bin/software-factory",
    home: "/home/f",
  });
  assert.match(
    unit,
    /ExecStart=\/usr\/bin\/node "\/srv\/Santa Shop\/node_modules\/\.bin\/software-factory" "\/srv\/Santa Shop" --local --no-open --port 4400/,
  );
  assert.match(unit, /Restart=always/);
  assert.match(
    unit,
    /EnvironmentFile=\/home\/f\/\.config\/software-factory\/software-factory-santa-shop\.env/,
  );
  assert.equal(
    envText({ CLAUDE_CODE_OAUTH_TOKEN: "t", OTHER: "x" }),
    "PATH=/usr/local/bin:/usr/bin:/bin\nCLAUDE_CODE_OAUTH_TOKEN=t\n",
  );
});

test("install writes the service, starts it and says how to look at it", () => {
  const { home, project } = place();
  const { pretend, ran } = host(home, {
    "loginctl show-user factory --property=Linger": {
      code: 0,
      out: "Linger=yes\n",
    },
  });
  const { lines, out } = said();
  const code = serverCommand(project, ["install"], "4400", out, pretend);
  assert.equal(code, 0, lines.join("\n"));
  const name = "software-factory-santa-shop";
  const unit = readFileSync(
    join(home, ".config", "systemd", "user", `${name}.service`),
    "utf8",
  );
  assert.match(unit, /node_modules\/\.bin\/software-factory/);
  assert.match(unit, /--port 4400/);
  const env = join(home, ".config", "software-factory", `${name}.env`);
  assert.match(readFileSync(env, "utf8"), /GH_TOKEN=gh-1/);
  assert.equal(statSync(env).mode & 0o777, 0o600);
  assert.ok(ran.includes(`systemctl --user enable ${name}`));
  assert.ok(ran.includes(`systemctl --user restart ${name}`));
  const text = lines.join("\n");
  assert.match(text, /starts with the server/);
  assert.match(text, /ssh -L 4400:localhost:4400 factory@/);
  assert.match(text, /turn the builder off/);
});

test("install says what is missing and installs nothing", () => {
  const { home, project } = place(false);
  const { pretend, ran } = host(home, {
    "gh auth status": { code: 1, out: "not logged in" },
  });
  const { lines, out } = said();
  assert.equal(serverCommand(project, ["install"], undefined, out, pretend), 1);
  const text = lines.join("\n");
  assert.match(text, /✗ GitHub CLI, signed in\n {4}Install it/);
  assert.match(text, /✗ Claude Code, signed in/);
  assert.match(text, /✓ git/);
  assert.match(text, /Nothing is installed yet/);
  assert.ok(!ran.some((line) => line.startsWith("systemctl --user enable")));
  assert.equal(existsSync(join(home, ".config", "systemd")), false);
});

test("without lingering it asks for sudo once; a failing systemctl is said", () => {
  const { home, project } = place();
  const lingerless = host(home, {
    "loginctl enable-linger factory": { code: 1, out: "denied" },
  });
  const first = said();
  serverCommand(project, ["install"], undefined, first.out, lingerless.pretend);
  assert.match(first.lines.join("\n"), /sudo loginctl enable-linger factory/);
  assert.match(first.lines.join("\n"), /port 4300/);

  const broken = host(home, {
    "systemctl --user daemon-reload": { code: 1, out: "no bus" },
  });
  const second = said();
  assert.equal(
    serverCommand(project, ["install"], undefined, second.out, broken.pretend),
    1,
  );
  assert.match(second.lines.join("\n"), /daemon-reload failed:\nno bus/);
});

test("status, logs and remove; refused off Linux and outside a factory", () => {
  const { home, project } = place();
  const name = "software-factory-santa-shop";
  const running = host(home, {
    [`systemctl --user is-active ${name}`]: { code: 0, out: "active\n" },
  });
  const one = said();
  assert.equal(
    serverCommand(project, ["status"], undefined, one.out, running.pretend),
    0,
  );
  assert.match(one.lines[0] ?? "", /runs/);
  const stopped = host(home, {
    [`systemctl --user is-active ${name}`]: { code: 3, out: "failed\n" },
  });
  const two = said();
  assert.equal(
    serverCommand(project, ["status"], undefined, two.out, stopped.pretend),
    1,
  );
  assert.match(two.lines[0] ?? "", /does not run \(failed\)/);

  assert.equal(
    serverCommand(project, ["logs"], undefined, two.out, running.pretend),
    0,
  );
  assert.deepEqual(running.followed, [`journalctl --user -u ${name} -f`]);

  serverCommand(project, ["install"], undefined, said().out, running.pretend);
  const three = said();
  assert.equal(
    serverCommand(project, ["remove"], undefined, three.out, running.pretend),
    0,
  );
  assert.equal(
    existsSync(join(home, ".config", "systemd", "user", `${name}.service`)),
    false,
  );
  assert.match(three.lines[0] ?? "", /taken away/);

  const usage = said();
  assert.equal(
    serverCommand(project, ["start"], undefined, usage.out, running.pretend),
    2,
  );
  assert.match(usage.lines[0] ?? "", /server install/);

  const mac = said();
  assert.equal(
    serverCommand(project, ["install"], undefined, mac.out, {
      ...running.pretend,
      platform: "darwin",
    }),
    1,
  );
  assert.match(mac.lines[0] ?? "", /Linux server/);
  const nowhere = said();
  assert.equal(
    serverCommand(home, ["install"], undefined, nowhere.out, running.pretend),
    1,
  );
  assert.match(nowhere.lines[0] ?? "", /no factory here/);
});
