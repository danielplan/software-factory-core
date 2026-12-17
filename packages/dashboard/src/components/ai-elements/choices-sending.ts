// How each answer of a question shows once one was tapped: the tapped
// answers load, the others wait. Nothing clears it but a refusal: when the
// question folds to what was picked, it is gone from the page.

export type ChoiceRow = "idle" | "sending" | "held";

// `sent`: the labels that were sent (none for the person's own words), or
// null while nothing was sent.
export function choiceRows(
  labels: readonly string[],
  sent: readonly string[] | null,
): ChoiceRow[] {
  return labels.map((label) => {
    if (sent === null) return "idle";
    return sent.includes(label) ? "sending" : "held";
  });
}
