// Implement's turn with its copy's products already started by the factory,
// as the feature check has them: left to start them itself, the builder was
// often refused and handed over changes nobody had seen (#722). Unlike the
// check, building goes on when they do not start: the builder is told why.

import { beforeAnswer } from "../../../extension-guides.ts";
import { withCheckControl } from "./check-control.ts";
import { productsSection, startedSections } from "./copy-products.ts";
import { withRestartableCopyProducts } from "./copy-servers.ts";
import type { StepNeeds } from "./step-needs.ts";
import { type During, notKept, untilGoing } from "./step-parts.ts";
import { ScreensDidNotStart } from "./screens-failed.ts";
import type { Available } from "@software-factory/core";

export async function withImplementProducts<A>(
  tools: {
    available: Available;
    at: { build: () => Promise<{ path: string }> };
    onActivity: (line: string) => void;
    during?: During;
  },
  prompt: string,
  // The turn, never refused for want of a browser, with what its session is
  // told to restart a product.
  turn: (prompt: string, needs: StepNeeds) => Promise<A>,
): Promise<A> {
  const copy = (await tools.at.build()).path;
  const products = { started: false };
  try {
    return await untilGoing(tools.during ?? notKept, "products", (going) =>
      withRestartableCopyProducts(
        copy,
        tools.available,
        tools.onActivity,
        async (open) => {
          products.started = true;
          going();
          return await withCheckControl(
            open,
            async (control) => {
              const section = productsSection(
                copy,
                tools.available,
                open.started,
                false,
                Boolean(control),
              );
              const told = [section, control?.guide].filter(Boolean);
              return await turn(beforeAnswer(prompt, told.join("\n\n")), {
                browser: false,
                apps: open.written,
                ...(control ? { env: control.env } : {}),
              });
            },
            (now) => startedSections(copy, tools.available, now, false),
          );
        },
      ),
    );
  } catch (error) {
    if (products.started) throw error;
    const why = whyOf(error);
    tools.onActivity("The copy's products did not start; building goes on");
    return await turn(beforeAnswer(prompt, notStartedSection(why)), {
      browser: false,
    });
  }
}

function whyOf(error: unknown): string {
  if (error instanceof ScreensDidNotStart) return error.output;
  return error instanceof Error ? error.message : String(error);
}

function notStartedSection(why: string): string {
  return `## Your copy's products did not start

The factory tried to start your copy's products for this step and could not:

${why.trim()}

Go on building: this alone never stops the card.
Never start them yourself, and never write a server or a script to show their pages.
What you could not see on screen and that touches a promise of the card, leave open on your page (\`- [ ]\`) with why.`;
}
