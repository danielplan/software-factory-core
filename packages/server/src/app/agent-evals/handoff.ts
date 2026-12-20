import { join } from "node:path";
import { KobbleStore, type Claude } from "@software-factory/core";
import { providerProblem } from "../../evals/provider-problem.ts";
import type { EvalCase } from "../../evals/runner.ts";
import { newExploration } from "../../extensions/explorations/actions.ts";
import { EMPTY_CARD } from "../../extensions/explorations/card.ts";
import { cardUpdater } from "../../extensions/explorations/card-update.ts";
import { Refused } from "../../refused.ts";

export function handoffCase(agent: Claude): EvalCase {
  return {
    id: "handoff-named-parts",
    expected:
      "Save two agreed UI/UX lines: the progress strip shows steps in order and highlights the current step, and the message panel shows the latest update.",
    async run({ directory }) {
      const store = new KobbleStore(join(directory, "factory"));
      const { id } = newExploration(store, { title: "Request details" }, null);
      store.saveCard(id, {
        ...EMPTY_CARD,
        uiux: [
          { id: "l-1", text: "Progress strip.", agreed: true },
          { id: "l-2", text: "Message panel.", agreed: true },
        ],
      });
      store.saveConversation(id, {
        session: null,
        messages: [
          {
            from: "you",
            text: "Confirmed: the progress strip shows the request's steps in order and highlights the current step. The message panel shows the latest update.",
          },
        ],
      });
      let unavailable: string | undefined;
      const update = cardUpdater({
        project: directory,
        store: () => store,
        claude: {
          async run(options) {
            const result = await agent.run({
              ...options,
              editFolder: directory,
              env: { SOFTWARE_FACTORY_HOME: join(directory, ".factory-home") },
              timeLimitMs: 120_000,
            });
            if (!result.ok) unavailable = providerProblem(result.error);
            return result;
          },
        },
      });
      try {
        await update(id);
      } catch (error) {
        if (unavailable) return { unavailable };
        if (error instanceof Refused) {
          return {
            passed: false,
            observed: ["Plan updater rejected the structured answer"],
          };
        }
        throw error;
      }
      return namedParts(store, id);
    },
  };
}

function namedParts(store: KobbleStore, id: string) {
  const lines = store.card(id)?.uiux.filter((line) => line.agreed) ?? [];
  const progress = lines.find(({ text }) => /progress strip/i.test(text));
  const message = lines.find(({ text }) => /message panel/i.test(text));
  const orderedAndCurrent = [
    /\bsteps\b/i,
    /\border(?:ed)?\b/i,
    /\bcurrent\b/i,
    /highlight|mark|light/i,
  ].every((pattern) => pattern.test(progress?.text ?? ""));
  const latestUpdate = /\b(?:latest|most recent)\b.*\bupdate\b/i.test(
    message?.text ?? "",
  );
  const separateLines =
    progress !== undefined &&
    message !== undefined &&
    progress.id !== message.id;
  return {
    passed:
      orderedAndCurrent && latestUpdate && separateLines && lines.length === 2,
    observed: [
      `Agreed UI/UX lines: ${String(lines.length)}`,
      `Progress strip explains order and current step: ${String(orderedAndCurrent)}`,
      `Message panel explains its latest update: ${String(latestUpdate)}`,
      `Parts are on separate lines: ${String(separateLines)}`,
    ],
  };
}
