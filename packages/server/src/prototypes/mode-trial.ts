// Trying a start command Doodle's build proposes (mode.ts, `trial`): it is
// run in the version's copy, beside whatever else runs; it must say where it
// runs (FACTORY_URL=…) and that address must answer. It is stopped again;
// why not, when it fails.

import type { ChildProcess } from "node:child_process";

import { type PrototypeCopy, urlIn } from "./copies.ts";
import { versionWorkspace } from "./workspace.ts";
import { answers, finished, spawnIn } from "./mode-process.ts";
import { whyOf } from "./start-errors.ts";

export async function tryStart(
  on: {
    project: string;
    copy: PrototypeCopy;
    // Keeps the child where the mode can end it with the factory.
    hold: (child: ChildProcess) => void;
    end: () => void;
  },
  command: string,
  within: number,
): Promise<{ ok: true } | { ok: false; why: string }> {
  await versionWorkspace(on.project, on.copy);
  const child = spawnIn(on.copy, command);
  on.hold(child);
  const seen: { url: string | null; over: boolean } = {
    url: null,
    over: false,
  };
  const ended = finished(child, (line) => {
    seen.url = urlIn(line) ?? seen.url;
  });
  void ended.then(() => {
    seen.over = true;
  });
  const until = Date.now() + within;
  let answered = false;
  while (!seen.over && !answered && Date.now() < until) {
    if (seen.url !== null) answered = await answers(seen.url);
    if (!answered) await new Promise((done) => setTimeout(done, 400));
  }
  const ownEnd = seen.over;
  on.end();
  const { lines } = await ended;
  if (answered) return { ok: true };
  if (seen.url !== null)
    return {
      ok: false,
      why: `It said it runs at ${seen.url}, but nothing answered there.`,
    };
  return {
    ok: false,
    why: ownEnd
      ? whyOf(lines)
      : `Nothing said where it runs within ${String(Math.round(within / 60_000))} minutes. ${lines.join("\n")}`.trim(),
  };
}
