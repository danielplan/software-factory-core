// One turn of a step with a conversation of its own: its first message, and
// its copy's products with a screen running meanwhile, started and stopped by
// the factory (copy-servers.ts). When they do not start the turn still runs,
// told why: what a person can see may be in the change and its tests.

import { join } from "node:path";

import { FACTORY_FOLDER } from "@software-factory/core";

import { beforeAnswer } from "../../../extension-guides.ts";
import { withCheckControl } from "./check-control.ts";
import { productsSection } from "./copy-products.ts";
import { withSimulatorSettings } from "../phone/settings.ts";
import { phoneAppOf } from "../phone/step.ts";
import {
  copyParts,
  type Started,
  withRestartableCopyProducts,
} from "./copy-servers.ts";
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

// The phone app Try it has, for its simulator.
const phoneNeed = (
  { available }: LineTools,
  { step }: OwnTurn,
  copy: string,
  started: Started[],
) =>
  step === "try"
    ? phoneAppOf(
        join(copy, FACTORY_FOLDER),
        copyParts(copy, available),
        started,
      )
    : null;

// Try it's phone app runs with the copy's own addresses.
const withSettingsOf = <T>(
  { step }: OwnTurn,
  copy: string,
  available: LineTools["available"],
  work: () => Promise<T>,
) => (step === "try" ? withSimulatorSettings(copy, available, work) : work());

// Sends the step's message, with what else this turn is told.
const taker =
  (tools: LineTools, own: OwnTurn, copy: string, conversation: Conversation) =>
  (more: string[], needs: StepNeeds) => {
    const message = stepMessage({
      step: own.step,
      card: tools.card,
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

export async function ownTurn(
  tools: LineTools,
  own: OwnTurn,
  conversation: Conversation,
): Promise<Answer> {
  const copy = (await tools.at.build()).path;
  const take = taker(tools, own, copy, conversation);
  const products = { started: false };
  try {
    const run = () =>
      withRestartableCopyProducts(
        copy,
        tools.available,
        tools.onActivity,
        async (open) => {
          products.started = true;
          const phone = phoneNeed(tools, own, copy, open.started);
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
    return await withSettingsOf(own, copy, tools.available, run);
  } catch (error) {
    if (products.started || !(error instanceof ScreensDidNotStart)) throw error;
    tools.onActivity("The copy's products did not start; trying goes on");
    return await take([notStarted(error.output)], { browser: false });
  }
}
