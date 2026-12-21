// Why the copy's products did not start (copy-servers.ts), as the card and
// the builder are told it.

import type { Part } from "@software-factory/core";
import type { PartView } from "@software-factory/launcher";

// The copy's products did not start: what the launcher said, and the last
// lines each one wrote while starting. The feature check is then not run (an
// agent shown a copy that does not answer only guessed that "the servers are
// down", with no reason) and the card says why; Implement goes on, told why
// (implement-products.ts).
export class ScreensDidNotStart extends Error {
  // `output`: each failing part's problem and what it wrote, by itself.
  readonly output: string;
  constructor(message: string, output: string = message) {
    super(message);
    this.output = output;
  }
}

const OUTPUT_LINES = 15;
// Of those, the first lines are kept too: a crash puts what went wrong (the
// missing module's name) at the top and the stack under it.
const HEAD_LINES = 5;

// The first lines and the last of what a part wrote, when it wrote more than
// fits.
export function shortened(details: string[]): string[] {
  if (details.length <= OUTPUT_LINES) return details;
  return [
    ...details.slice(0, HEAD_LINES),
    "…",
    ...details.slice(-(OUTPUT_LINES - HEAD_LINES)),
  ];
}

// Why the products did not start, as the check's card says it: the
// launcher's own words for each part with a problem (a screen, or what it
// needs first) and the tail of what it wrote.
export function didNotStart(
  state: PartView[],
  failing: Part[],
): ScreensDidNotStart {
  const lines = state.flatMap(({ id, name, problem }) => {
    if (!problem) return [];
    const tail = shortened(problem.details).join("\n");
    const said = tail ? `\n\n\`\`\`\n${tail}\n\`\`\`` : "";
    return [
      `- **${name}** (\`${id}\`): ${problem.title}. ${problem.text}${said}`,
    ];
  });
  const names = failing.map((part) => `**${part.name}**`).join(", ");
  const why = lines.map((line) => `\n\n${line}`).join("");
  return new ScreensDidNotStart(
    `The factory could not start the copy's products to check the feature (${names} did not answer), so the check did not run.${why}`,
    why || `${names} did not answer.`,
  );
}
