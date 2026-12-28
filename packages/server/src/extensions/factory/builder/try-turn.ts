// One turn of a step with a conversation of its own: its first message, and
// its copy's products with a screen running meanwhile, started and stopped by
// the factory (copy-servers.ts). When they do not start the turn still runs,
// told why: what a person can see may be in the change and its tests.

import { join } from "node:path";

import { FACTORY_FOLDER, type Product } from "@software-factory/core";

import { beforeAnswer } from "../../../extension-guides.ts";
import { withCheckControl } from "./check-control.ts";
import { changedFiles } from "./checks.ts";
import { type Change, changedSection } from "./changed-products.ts";
import { productsSection, startedSections } from "./copy-products.ts";
import { withSimulatorSettings } from "../phone/settings.ts";
import { phoneAppOf } from "../phone/step.ts";
import {
  copyParts,
  type Started,
  withRestartableCopyProducts,
} from "./copy-servers.ts";
import type { Answer, Conversation, LineTools } from "./line-tools.ts";
import { notKept, untilGoing } from "./step-parts.ts";
import { ScreensDidNotStart } from "./screens-failed.ts";
import { stepMessage } from "./step-message.ts";
import type { StepNeeds } from "./step-needs.ts";
import type { StepKind } from "./step-tools.ts";
import { builtSection, builtToTry, checkBuilt } from "./try-built.ts";

export type OwnTurn = {
  step: StepKind;
  task?: { says: string };
  report: string | null;
  // What this turn is told besides.
  facts: string[];
  // The built version's check runs first: a round's first turn.
  check?: boolean;
  // What the card changes, for Try it: said to it, and what ran is noted.
  change?: Change;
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
      available: tools.available,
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

// The products whose built version Try it tries for this card.
async function builtOf(
  { codeHost, available }: LineTools,
  { step }: OwnTurn,
  copy: string,
): Promise<Product[]> {
  if (step !== "try") return [];
  return await builtToTry(copy, available, async () =>
    changedFiles(copy, await codeHost.baseBranch()),
  );
}

// The built version's check, when this turn starts with it: its failure is
// the turn's answer, and nobody is asked to look.
async function builtFailure(
  { shell, onActivity }: LineTools,
  { check }: OwnTurn,
  copy: string,
  built: Product[],
  started: boolean,
): Promise<Answer | null> {
  if (!check) return null;
  const report = await checkBuilt(copy, built, { started, shell, onActivity });
  return report === null
    ? null
    : { status: "back", text: report, builtFailed: true };
}

type OpenProducts = Parameters<
  Parameters<typeof withRestartableCopyProducts>[3]
>[0];

// The turn with its copy's products running: told which they are, and able
// to restart them and to have one started that is off.
async function withProducts(
  { tools, own, copy }: { tools: LineTools; own: OwnTurn; copy: string },
  open: OpenProducts,
  built: Product[],
  take: ReturnType<typeof taker>,
): Promise<Answer> {
  const { available } = tools;
  const trying = own.step === "try";
  const phone = phoneNeed(tools, own, copy, open.started);
  const told = (control: string | undefined) => [
    changedSection(own.change, open.started),
    productsSection(
      copy,
      available,
      open.started,
      trying,
      control !== undefined,
    ),
    builtSection(built),
    control ?? "",
  ];
  try {
    return await withCheckControl(
      open,
      async (control) =>
        take(told(control?.guide), {
          browser: open.started.some((one) => one.screen),
          apps: open.written,
          ...(control ? { env: control.env } : {}),
          ...(phone ? { phone } : {}),
        }),
      (now) => startedSections(copy, available, now, trying),
    );
  } finally {
    for (const one of open.started) own.change?.ran.add(one.id);
  }
}

export async function ownTurn(
  tools: LineTools,
  own: OwnTurn,
  conversation: Conversation,
): Promise<Answer> {
  const copy = (await tools.at.build()).path;
  const take = taker(tools, own, copy, conversation);
  const built = await builtOf(tools, own, copy);
  const products = { started: false };
  try {
    const run = () =>
      untilGoing(tools.during ?? notKept, "products", (going) =>
        withRestartableCopyProducts(
          copy,
          tools.available,
          tools.onActivity,
          async (open) => {
            going();
            products.started = true;
            const failed = await builtFailure(tools, own, copy, built, true);
            return (
              failed ??
              (await withProducts({ tools, own, copy }, open, built, take))
            );
          },
          built,
        ),
      );
    return await withSettingsOf(own, copy, tools.available, run);
  } catch (error) {
    if (products.started || !(error instanceof ScreensDidNotStart)) throw error;
    // A build that fails keeps the product from starting: the check says so.
    const failed = await builtFailure(tools, own, copy, built, false);
    if (failed) return failed;
    tools.onActivity("The copy's products did not start; trying goes on");
    const changed = changedSection(own.change, []);
    return await take([changed, notStarted(error.output)], { browser: false });
  }
}
