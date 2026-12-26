// One turn of a step with a conversation of its own: its first message, and
// its copy's products with a screen running meanwhile, started and stopped by
// the factory (copy-servers.ts). When they do not start the turn still runs,
// told why: what a person can see may be in the change and its tests.

import { join } from "node:path";

import { FACTORY_FOLDER } from "@software-factory/core";

import { beforeAnswer } from "../../../extension-guides.ts";
import { withCheckControl } from "./check-control.ts";
import { productsSection } from "./copy-products.ts";
import { phoneAppOf } from "../phone/step.ts";
import { copyParts, withRestartableCopyProducts } from "./copy-servers.ts";
import type { Answer, Conversation, LineTools } from "./line-tools.ts";
import { ScreensDidNotStart } from "./screens-failed.ts";
import { stepMessage } from "./step-message.ts";
import type { StepNeeds } from "./step-needs.ts";
import type { StepKind } from "./step-tools.ts";

export type OwnTurn = {
  step: StepKind;
  task?: { says: string };
  report: string | null;
  // What this turn is told besides.
  facts: string[];
};

const notStarted = (output: string) =>
  `The app did not start this time:\n\n${output.trim()}\n\nLook at what the change and its tests show; when something only a running app can show stays open, leave it open on the page, and end with \`needs you\` if a person has to look.`;

export async function ownTurn(
  tools: LineTools,
  own: OwnTurn,
  conversation: Conversation,
): Promise<Answer> {
  const copy = (await tools.at.build()).path;
  const { card } = tools;
  const take = (more: string[], needs: StepNeeds) => {
    const message = stepMessage({
      step: own.step,
      card,
      copy,
      report: own.report,
      facts: [...own.facts],
      ...(own.task ? { task: own.task } : {}),
    });
    const told = more.filter(Boolean).join("\n\n");
    return tools.agent(
      told ? beforeAnswer(message, told) : message,
      { ...conversation },
      undefined,
      needs,
      own.step,
    );
  };
  const products = { started: false };
  try {
    return await withRestartableCopyProducts(
      copy,
      tools.available,
      tools.onActivity,
      async (open) => {
        products.started = true;
        const phone =
          own.step === "try"
            ? phoneAppOf(
                join(copy, FACTORY_FOLDER),
                copyParts(copy, tools.available),
                open.started,
              )
            : null;
        return await withCheckControl(open, async (control) =>
          take(
            [
              productsSection(
                copy,
                tools.available,
                open.started,
                own.step === "try",
              ),
              control?.guide ?? "",
            ],
            {
              browser: open.started.some((one) => one.screen),
              ...(control ? { env: control.env } : {}),
              ...(phone ? { phone } : {}),
            },
          ),
        );
      },
    );
  } catch (error) {
    if (products.started || !(error instanceof ScreensDidNotStart)) throw error;
    tools.onActivity("The copy's products did not start; trying goes on");
    return await take([notStarted(error.output)], { browser: false });
  }
}
