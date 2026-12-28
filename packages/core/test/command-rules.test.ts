import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { test } from "node:test";

import { refusedCommand } from "../src/index.ts";

const runs = (command: string, powershell = false) => {
  assert.equal(refusedCommand(command, powershell), null, command);
};
const stays = (command: string, powershell = false) => {
  assert.ok(refusedCommand(command, powershell), command);
};

test("a pause of up to 10 seconds runs, also in a short loop or a chain", () => {
  for (const command of [
    "sleep 5",
    "sleep 10 && curl http://127.0.0.1:3000",
    "sleep 3; sleep 3; sleep 3",
    "for i in 1 2 3; do sleep 2; done",
    "for i in {1..5}; do sleep 1; done",
    "for i in $(seq 1 4); do sleep 2; done",
  ])
    runs(command);
  runs("Start-Sleep -Seconds 5", true);
  runs("Start-Sleep -Milliseconds 9000", true);
});

test("a longer pause is refused, also when a loop or a chain adds up to it", () => {
  for (const command of [
    "sleep 11",
    "sleep 1m",
    "sleep 6 && sleep 6",
    "npm test; sleep 600",
    "for i in $(seq 30); do sleep 1; done",
    "for i in 1 2 3; do for j in 1 2 3 4; do sleep 1; done; done",
    "while ! curl -s localhost; do sleep 1; done",
    "until [ -f a ]\ndo\n  sleep 2\ndone",
    "sleep $WAIT",
    "sleep infinity",
    "bash -c 'sleep 60'",
    'echo "$(sleep 60)"',
    "FOO=1 nohup sleep 60 &",
    "timeout 100 /bin/sleep 60",
  ])
    stays(command);
  stays("Start-Sleep 30", true);
  stays("while ($true) { Start-Sleep 1 }", true);
});

test("the word sleep that is written, not run, is no pause", () => {
  for (const command of [
    'echo "sleep 60"',
    "grep -rn 'sleep 60' src # sleep 60",
    "cat > factory/scratch/wait.sh <<'EOF'\nsleep 60\nEOF\nls",
    'node -e "setTimeout(() => {}, 10) // sleep 60"',
  ])
    runs(command);
});

test("database containers are Kobble's to start and remove", () => {
  for (const command of [
    "docker run -d postgres:17",
    "docker rm -f shop-db",
    "docker ps -q | xargs docker rm",
    "docker ps -aq | xargs -r -n 1 docker rm -f",
    "docker ps -q | xargs -I {} docker stop {}",
    "docker volume prune -f",
    "docker compose up -d --wait",
    "docker-compose down -v",
    "podman stop db",
    "cd app && npm run db:start",
  ])
    stays(command);
  for (const command of [
    "docker ps",
    "git ls-files | xargs -n 1 wc -l",
    "docker build -t shop .",
    "docker run --rm node:24 node -v",
    "docker logs db",
  ])
    runs(command);
});

test("Claude Code's hook refuses with 2 and says what to do instead", () => {
  const hook = join(import.meta.dirname, "../src/agents/command-guard.ts");
  const run = (command: string) =>
    spawnSync(process.execPath, [hook], {
      input: JSON.stringify({ tool_name: "Bash", tool_input: { command } }),
      encoding: "utf8",
    });
  const refused = run("sleep 60");
  assert.equal(refused.status, 2);
  assert.match(refused.stderr, /Instead:/);
  assert.equal(run("sleep 2").status, 0);
});
