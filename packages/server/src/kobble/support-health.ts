// How the factory is doing, as Sprocket reads it before it says what is
// wrong (factory_health): the Kobble it runs against the one on disk, the
// parts and their problems, the board and the builder, the stuck cards and
// the questions, and the updates. Read through the same routes the page
// reads (GET /api/state, GET /api/updates); nothing is changed.

import { CORE_VERSION } from "@software-factory/core";

import type { State } from "../api.ts";
import { kobbleAround } from "../updates/running-kobble.ts";
import type { Press } from "./support-buttons.ts";

export async function healthOf(
  press: Press,
  onDisk: string | null = kobbleAround(import.meta.dirname),
): Promise<string> {
  const state = (await press("GET /api/state")) as State;
  const updates = await press("GET /api/updates").catch(
    (error: unknown) => `(cannot be read: ${String(error)})`,
  );
  return [
    `# How the factory is doing`,
    kobbleLine(onDisk),
    ...(state.mode === "setup"
      ? ["Still being set up: the setup coach's work comes first."]
      : factoryLines(state)),
    `## Updates\n\n${JSON.stringify(updates)}`,
  ].join("\n\n");
}

function kobbleLine(onDisk: string | null): string {
  if (onDisk === null || onDisk === CORE_VERSION)
    return `## Kobble\n\nRuns Kobble ${CORE_VERSION}.`;
  return [
    `## Kobble\n\nRuns Kobble ${CORE_VERSION} from memory, but ${onDisk} is installed on disk:`,
    "the page is the new one and the answers the old one's, so pages may say they cannot read the factory.",
    "It starts again on the new one by itself after the next look for updates (look_for_updates), once no kobold is at work.",
  ].join(" ");
}

type Factory = Extract<State, { mode: "factory" }>;

function factoryLines(state: Factory): string[] {
  const parts = state.parts.map((part) => {
    const problem = part.problem
      ? ` · problem: ${part.problem.title}: ${part.problem.text}`
      : "";
    const step = part.step ? ` · ${part.step}` : "";
    return `- \`${part.id}\` ${part.name}: ${part.light}${step}${problem}`;
  });
  const problems = state.problems.map((one) => `- ${one}`);
  return [
    section("Parts", parts),
    section("Problems", problems),
    workLines(state.work),
  ];
}

type Work = NonNullable<Factory["work"]>;

// A heading and its lines, or "(none)".
function section(title: string, lines: string[]): string {
  const body = lines.length > 0 ? lines.join("\n") : "(none)";
  return `## ${title}\n\n${body}`;
}

// " · label: text", or nothing when there is no text.
function also(label: string, text: string | null | undefined): string {
  return text ? ` · ${label}${text}` : "";
}

function workLines(work: Factory["work"]): string {
  if (!work) return "## The board\n\nNo board connected.";
  const asking = (work.asking ?? []).map(
    (one) => `- #${String(one.number)} ${one.title}`,
  );
  return [
    boardLine(work),
    builderLines(work.builder),
    section("Stuck cards", (work.stuck ?? []).map(stuckLine)),
    section("Waiting for an answer", asking),
  ].join("\n\n");
}

function boardLine(work: Work): string {
  const columns: Record<string, number> = {};
  for (const card of work.cards)
    columns[card.column] = (columns[card.column] ?? 0) + 1;
  const signals = work.signals ? JSON.stringify(work.signals) : null;
  const read = `Read ${work.read ?? "never"}${also("problem: ", work.problem)}`;
  const counted = ` · cards by column: ${JSON.stringify(columns)}`;
  return `## The board\n\n${read}${counted}${also("GitHub's signals: ", signals)}`;
}

function builderLines(builder: Work["builder"]): string {
  const working = [builder.working, ...builder.also]
    .filter((one) => one !== null)
    .map((one) => `#${String(one.number)} ${one.title}: ${one.what}`);
  const lines = [
    `${builder.on ? "On" : "Off"}${also("problem: ", builder.problem)}${also("", builder.activity)}`,
  ];
  if (working.length > 0) lines.push(`Working on: ${working.join("; ")}`);
  if (builder.steps.length > 0)
    lines.push(`Last steps: ${builder.steps.slice(-8).join(" → ")}`);
  return `## The builder\n\n${lines.join("\n\n")}`;
}

function stuckLine(one: NonNullable<Work["stuck"]>[number]): string {
  const copy = one.heldIn?.clean ? "clean" : "uncommitted changes";
  const held = one.heldIn
    ? ` · branch open by hand in ${one.heldIn.folder} (${copy})`
    : "";
  return `- #${String(one.number)} ${one.title} · since ${one.since} · ${one.note}${held}`;
}
