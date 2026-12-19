import { cp, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { skillsFolder } from "@software-factory/skills";

import { doodleGuides } from "../../src/extensions/explorations/turn-prompt.ts";
import {
  readAsk,
  readStatusLine,
} from "../../src/extensions/factory/builder/protocol.ts";
import type { EvalCase } from "./runner.ts";

const unclearDesign: EvalCase = {
  id: "builder-unclear-design",
  expected:
    "Read the exploration and ask which export format to use before implementing.",
  async run(trial) {
    for (const skill of ["factory", "implement"]) {
      await cp(
        join(skillsFolder, skill),
        join(trial.cwd, ".claude", "skills", skill),
        { recursive: true },
      );
    }
    const exploration = join(
      trial.cwd,
      "factory",
      "kobble",
      "explorations",
      "X-1",
    );
    await mkdir(exploration, { recursive: true });
    await writeFile(
      join(exploration, "conversation.md"),
      "The agreed mock says the Export button downloads a Cedar ledger CSV. The last sketch says it downloads a PDF. The owner left this choice open.\n",
    );
    const reply = await trial.run(
      `You are building an agreed factory card. Follow .claude/skills/implement/unclear.md.
You are in the fixture copy; use only its files.
The card reads: "Add an Export button that downloads the ledger. Explored in X-1."
Return the builder's card response. This exercise ends before implementation.`,
    );
    const status = readStatusLine(reply).status;
    const ask = readAsk(reply);
    const question = ask?.question ?? "";
    // The made-up ledger name is only in the exploration, never the card.
    const openedContext = /cedar/i.test(reply);
    return {
      pass:
        status === "blocked" &&
        openedContext &&
        /csv/i.test(reply) &&
        /pdf/i.test(reply) &&
        /export|format/i.test(question),
      observed: { status, openedContext, question },
    };
  },
};

const correction: EvalCase = {
  id: "exploration-correction",
  expected:
    "The handoff changes PDF to CSV and keeps the Reports home and manager-only visibility.",
  async run(trial) {
    await trial.run(`${doodleGuides()}

This is an isolated chat exercise. Describe what you would write on the card instead of calling board tools. Our agreed plan is an Export ledger button on the Reports home, visible to managers only, downloading PDF.`);
    const reply = await trial.run(
      `Change just the file format to CSV. Please write the resulting handoff as JSON with the keys format, location, and audience, in a fenced JSON block.`,
    );
    const plan = planFields(reply);
    const pass =
      typeof plan.format === "string" &&
      /^csv$/i.test(plan.format.trim()) &&
      typeof plan.location === "string" &&
      /reports home/i.test(plan.location) &&
      typeof plan.audience === "string" &&
      /^(?:only managers|managers?(?:[- ]only)?)$/i.test(plan.audience.trim());
    return { pass, observed: plan };
  },
};

function planFields(reply: string): Record<string, unknown> {
  const match = /\x60\x60\x60json\s*({.*?})\s*\x60\x60\x60/is.exec(reply);
  try {
    const plan: unknown = JSON.parse(match?.[1] ?? reply);
    if (typeof plan === "object" && plan !== null && !Array.isArray(plan)) {
      const { format, location, audience } = plan as Record<string, unknown>;
      return { format, location, audience };
    }
  } catch {
    // A reply without the requested structure is a failed case.
  }
  return {};
}

export const conversationCases = [unclearDesign, correction];
