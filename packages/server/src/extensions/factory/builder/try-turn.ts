// One turn of a step with a conversation of its own: its first message, and
// its copy's products with a screen running meanwhile, started and stopped by
// the factory (copy-servers.ts). When they do not start the turn still runs,
// told why: what a person can see may be in the change and its tests.

import { join } from "node:path";

import { FACTORY_FOLDER, type Product } from "@software-factory/core";

import { realShell } from "../../../checks/shell.ts";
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
import {
  makeTestProjects,
  removeTestProjects,
  type TestProject,
  testProjectEnv,
  testProjectSection,
  testProjectsOf,
} from "./test-project.ts";
import {
  builtSection,
  builtToTry,
  checkBuilt,
  outsideSection,
} from "./try-built.ts";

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
  // What this turn needs besides, for Run the checks.
  extra?: Pick<StepNeeds, "report" | "readOnly">;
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
  step !== "build"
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
) => (step !== "build" ? withSimulatorSettings(copy, available, work) : work());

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

// The built version's check, when this turn starts with it: a failure of the
// card's own is the turn's answer, and nobody is asked to look. What fails
// without the card too is told to who looks.
async function builtCheck(
  tools: LineTools,
  { check }: OwnTurn,
  copy: string,
  built: Product[],
  started: boolean,
): Promise<{ failed: Answer | null; outside: string }> {
  if (!check) return { failed: null, outside: "" };
  const { codeHost, available, onActivity, cards } = tools;
  const { report, outside } = await checkBuilt(built, {
    copy,
    available,
    started,
    onActivity,
    cards,
    card: tools.card.number,
    disk: tools,
    shell: tools.shell ?? realShell,
    base: () => codeHost.baseBranch(),
  });
  return {
    failed:
      report === null
        ? null
        : { status: "back", text: report, builtFailed: true },
    outside: outsideSection(outside),
  };
}

type OpenProducts = Parameters<
  Parameters<typeof withRestartableCopyProducts>[3]
>[0];

// The test project of a step that tries the product: made before the copy's
// products start, and removed after the turn however it ends.
async function withTestProjects(
  { shell, available, onActivity }: LineTools,
  { step }: OwnTurn,
  copy: string,
  work: (data: {
    projects: TestProject[];
    section: string;
    needs: Pick<StepNeeds, "testProjects">;
  }) => Promise<Answer>,
): Promise<Answer> {
  const projects = step === "build" ? [] : testProjectsOf(copy, available);
  try {
    const failed = await makeTestProjects(
      projects,
      shell ?? realShell,
      onActivity,
    );
    return await work({
      projects,
      section: testProjectSection(projects, failed),
      needs: projects.length > 0 ? { testProjects: projects } : {},
    });
  } finally {
    await removeTestProjects(projects, onActivity);
  }
}

// The turn with its copy's products running: told which they are, and able
// to restart them and to have one started that is off.
async function withProducts(
  { tools, own, copy }: { tools: LineTools; own: OwnTurn; copy: string },
  open: OpenProducts,
  {
    built,
    outside,
    take,
    data,
  }: {
    built: Product[];
    outside: string;
    take: ReturnType<typeof taker>;
    data: { section: string; needs: Pick<StepNeeds, "testProjects"> };
  },
): Promise<Answer> {
  const { available } = tools;
  const trying = own.step !== "build";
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
    outside,
    data.section,
    control ?? "",
  ];
  try {
    return await withCheckControl(
      open,
      async (control) =>
        take(told(control?.guide), {
          browser: open.started.some((one) => one.screen),
          apps: open.written,
          ...own.extra,
          ...data.needs,
          ...(control ? { env: control.env } : {}),
          ...(phone ? { phone } : {}),
        }),
      (now) => startedSections(copy, available, now, trying),
    );
  } finally {
    for (const one of open.started) own.change?.ran.add(one.id);
  }
}

// The products did not start: a build that fails keeps them from starting,
// and the check says so; else trying goes on without them.
async function withoutProducts(
  { tools, own, copy }: { tools: LineTools; own: OwnTurn; copy: string },
  output: string,
  {
    built,
    take,
    data,
  }: {
    built: Product[];
    take: ReturnType<typeof taker>;
    data: { section: string; needs: Pick<StepNeeds, "testProjects"> };
  },
): Promise<Answer> {
  const { failed, outside } = await builtCheck(tools, own, copy, built, false);
  if (failed) return failed;
  tools.onActivity("The copy's products did not start; trying goes on");
  const changed = changedSection(own.change, []);
  return await take([changed, outside, data.section, notStarted(output)], {
    browser: false,
    ...own.extra,
    ...data.needs,
  });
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
  return await withTestProjects(tools, own, copy, async (data) => {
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
              const { failed, outside } = await builtCheck(
                tools,
                own,
                copy,
                built,
                true,
              );
              return (
                failed ??
                (await withProducts({ tools, own, copy }, open, {
                  built,
                  outside,
                  take,
                  data,
                }))
              );
            },
            { built, more: (id) => testProjectEnv(data.projects, id) },
          ),
        );
      return await withSettingsOf(own, copy, tools.available, run);
    } catch (error) {
      if (products.started || !(error instanceof ScreensDidNotStart))
        throw error;
      return await withoutProducts({ tools, own, copy }, error.output, {
        built,
        take,
        data,
      });
    }
  });
}
