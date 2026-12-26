// The provider and model each visible agent uses. The values live in each
// person's general settings because provider sign-ins and model availability
// belong to this computer. Older grouped model settings remain until the UI
// saves the new per-agent choices.

import { readGroup, type SettingGroup } from "../settings/setting-groups.ts";
import { PERSONAL_FILE } from "../settings/team-file.ts";
import type { AgentId, Claude, Effort, RunOptions } from "./claude.ts";
import { TEAM_FILE } from "../settings/team-file.ts";

export const MODEL_KEY = "FACTORY_CLAUDE_MODEL";
export const MAKER_MODEL_KEY = "FACTORY_MAKER_MODEL";
export const TALK_EFFORT_KEY = "FACTORY_TALK_EFFORT";
export const MAKER_EFFORT_KEY = "FACTORY_MAKER_EFFORT";
export const BUILDER_MODEL_KEY = "FACTORY_BUILDER_MODEL";
export type ModelProvider = "claude" | "codex";
export const AGENTS: { id: AgentId; name: string; role: string }[] = [
  { id: "support", name: "Sprocket", role: "Talking with you" },
  { id: "explorer", name: "Doodle", role: "Exploring and prototyping" },
  { id: "builder", name: "Bolt", role: "Building and fixing cards" },
  { id: "tester", name: "Mimic", role: "Testing the product" },
  { id: "releaser", name: "Parcel", role: "Packing the next release" },
  { id: "sorter", name: "Sieve", role: "Sorting signals" },
];
export const providerKey = (agent: AgentId) =>
  `FACTORY_AGENT_${agent.toUpperCase()}_PROVIDER`;
export const agentModelKey = (agent: AgentId) =>
  `FACTORY_AGENT_${agent.toUpperCase()}_MODEL`;
// The kobolds who talk think a problem through before they answer: a short
// reply is only good when the thinking behind it was not.
const TALK_EFFORT_DEFAULT: Effort = "high";
const EFFORTS: Effort[] = ["low", "medium", "high", "xhigh", "max"];
// Making a prototype writes a lot of code that is thrown away or built again
// properly: a fast model is worth more there than a careful one.
const MAKER_DEFAULT = "sonnet";
// And it thinks less than the kobolds who talk: the explorer already read
// the code and said where to start, and the team reacts to what it sees.
const MAKER_EFFORT_DEFAULT: Effort = "medium";

// The models to pick from, by Claude Code's names for the newest of each.
export const MODEL_CHOICES = [
  { value: "opus", label: "Opus: the most careful, the slowest" },
  { value: "sonnet", label: "Sonnet: fast and good, for most work" },
  { value: "haiku", label: "Haiku: the fastest, for small things" },
];

export const modelSettings: SettingGroup = {
  id: "ai-model",
  name: "AI models",
  about: "Choose a provider and model for each agent.",
  file: PERSONAL_FILE,
  formerly: TEAM_FILE,
  usedBy: [],
  general: true,
  fields: [
    ...AGENTS.flatMap(({ id, name, role }) => [
      {
        key: providerKey(id),
        label: `${name} provider`,
        help: `Provider used by ${name} for ${role.toLowerCase()}.`,
        kind: "choice" as const,
        default: "claude",
        choices: [
          { value: "claude", label: "Claude Code" },
          { value: "codex", label: "Codex" },
        ],
      },
      {
        key: agentModelKey(id),
        label: `${name} model`,
        help: `Model used by ${name}. Leave blank to use the provider's default.`,
        kind: "text" as const,
        pattern: "^[A-Za-z0-9._:/-]*$",
      },
    ]),
    // Kept so upgrades and older factories can carry their existing choices
    // forward. The Settings page replaces these fields with the agent tiles.
    {
      key: MODEL_KEY,
      label: "Previous talking model",
      help: "Kept for upgrading older model settings.",
      kind: "choice",
      default: "",
      choices: [
        { value: "", label: "The account's default" },
        ...MODEL_CHOICES,
      ],
    },
    {
      key: TALK_EFFORT_KEY,
      label: "Previous talking effort",
      help: "Kept for upgrading older model settings.",
      kind: "choice",
      default: TALK_EFFORT_DEFAULT,
      choices: [
        { value: "medium", label: "Medium: quick answers" },
        { value: "high", label: "High: thinks it through" },
        { value: "xhigh", label: "Extra high: plans more deeply" },
        { value: "max", label: "Max: the deepest, the slowest" },
      ],
    },
    {
      key: MAKER_MODEL_KEY,
      label: "Previous prototype model",
      help: "Kept for upgrading older model settings.",
      kind: "choice",
      default: MAKER_DEFAULT,
      choices: MODEL_CHOICES,
    },
    {
      key: MAKER_EFFORT_KEY,
      label: "Previous prototype effort",
      help: "Kept for upgrading older model settings.",
      kind: "choice",
      default: MAKER_EFFORT_DEFAULT,
      choices: [
        { value: "low", label: "Low: the fastest" },
        { value: "medium", label: "Medium: fast, thinks enough" },
        { value: "high", label: "High: thinks it through, slower" },
      ],
    },
    {
      key: BUILDER_MODEL_KEY,
      label: "Previous builder model",
      help: "Kept for upgrading older model settings.",
      kind: "choice",
      choices: [
        { value: "", label: "The provider's default" },
        ...MODEL_CHOICES,
      ],
    },
  ],
};

// The model that makes prototypes: Sonnet unless someone chose another.
export function makerModel(root: string | null): string | undefined {
  if (!root) return MAKER_DEFAULT;
  const values = readGroup(modelSettings, root);
  const chosen = values[agentModelKey("explorer")];
  if (chosen === "default") return undefined;
  if (chosen?.trim()) return chosen.trim();
  const value = values[MAKER_MODEL_KEY];
  return value?.trim() || MAKER_DEFAULT;
}

// How hard the maker thinks: medium unless someone chose another.
export function makerEffort(root: string | null): Effort {
  if (!root) return MAKER_EFFORT_DEFAULT;
  const value = readGroup(modelSettings, root)[MAKER_EFFORT_KEY]?.trim();
  return EFFORTS.find((one) => one === value) ?? MAKER_EFFORT_DEFAULT;
}

export function providerOf(
  agent: AgentId,
  values: Record<string, string>,
): ModelProvider {
  return values[providerKey(agent)] === "codex" ? "codex" : "claude";
}

// The new per-agent value wins; otherwise the prior setting is carried
// forward until the owner picks a new one.
export function modelOf(
  agent: AgentId,
  values: Record<string, string>,
): string | undefined {
  const raw = values[agentModelKey(agent)];
  if (raw === "default") return undefined;
  const chosen = raw?.trim();
  if (chosen) return chosen;
  const oldKey = legacyModelKey(agent);
  const old = values[oldKey]?.trim();
  return old && old !== "" ? old : undefined;
}

function legacyModelKey(agent: AgentId): string {
  if (agent === "explorer") return MAKER_MODEL_KEY;
  if (agent === "builder") return BUILDER_MODEL_KEY;
  return MODEL_KEY;
}

// The model a turn without its own choice will use.
export function modelFor(
  agent: AgentId,
  root: string | null,
): string | undefined {
  const values = root ? readGroup(modelSettings, root) : {};
  return selectedRunModel(agent, providerOf(agent, values), values);
}

// How hard the kobolds who talk think: high unless someone chose another.
function talkingEffort(root: string | null): Effort {
  if (!root) return TALK_EFFORT_DEFAULT;
  const value = readGroup(modelSettings, root)[TALK_EFFORT_KEY]?.trim();
  return EFFORTS.find((one) => one === value) ?? TALK_EFFORT_DEFAULT;
}

// Claude Code that adds the model and the thinking for talking to every run
// that names none. The settings are read again on each run, so a change
// applies to the next turn.
export function withChosenModel(
  claude: Claude,
  root: () => string | null,
  codexRunner?: Claude,
) {
  const runnerBySession = new Map<string, Claude>();
  return {
    run(options: RunOptions) {
      const folder = root();
      const agent = options.agent ?? "support";
      const values = folder ? readGroup(modelSettings, folder) : {};
      const provider = providerOf(agent, values);
      const selected = provider === "codex" ? codexRunner : claude;
      if (!selected)
        return Promise.resolve({
          ok: false,
          text: "",
          error: "Codex is not available in this factory run.",
        });
      const sessionId = options.session?.id;
      if (sessionId) runnerBySession.set(sessionId, selected);
      const selectedOptions = runOptionsFor(
        options,
        agent,
        provider,
        values,
        folder,
      );
      const running = selected.run(selectedOptions);
      return sessionId
        ? running.finally(() => {
            if (runnerBySession.get(sessionId) === selected)
              runnerBySession.delete(sessionId);
          })
        : running;
    },
    problem(agent: AgentId = "builder") {
      const folder = root();
      const values = folder ? readGroup(modelSettings, folder) : {};
      const runner =
        providerOf(agent, values) === "codex" ? codexRunner : claude;
      return runner?.problem?.() ?? Promise.resolve(null);
    },
    tell(session: string, message: string) {
      return (
        (runnerBySession.get(session) ?? claude).tell?.(session, message) ??
        false
      );
    },
    interrupt(session: string) {
      return (
        (runnerBySession.get(session) ?? claude).interrupt?.(session) ?? false
      );
    },
  } satisfies Claude;
}

function runOptionsFor(
  options: RunOptions,
  agent: AgentId,
  provider: ModelProvider,
  values: Record<string, string>,
  folder: string | null,
): RunOptions {
  const model = selectedRunModel(agent, provider, values, options.model);
  let effort = options.effort;
  if (!effort && agent === "support") effort = talkingEffort(folder);
  return {
    ...options,
    model,
    ...(effort ? { effort } : {}),
  };
}

function selectedRunModel(
  agent: AgentId,
  provider: ModelProvider,
  values: Record<string, string>,
  model?: string,
): string | undefined {
  const modelKey = agentModelKey(agent);
  if (provider === "codex" || modelKey in values) return modelOf(agent, values);
  return (
    model ||
    (agent === "support" ? values[MODEL_KEY]?.trim() || undefined : model)
  );
}
