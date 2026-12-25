// Labels another program asks a card to carry (its build line, say): the
// ones GitHub lacks are made first, in a plain grey so a label the team
// already coloured keeps its colour, then all are put on the issue. Taken
// off again, only the ones the issue carries are asked for.

import { answer } from "../../github-cli.ts";
import type { Cli } from "../../github-cli.ts";

export async function addIssueLabels(
  cli: Cli,
  repository: string,
  number: number,
  labels: string[],
): Promise<void> {
  if (labels.length === 0) return;
  const repo = ["--repo", repository];
  const gh = async (args: string[]) => answer(await cli.run(args));
  const listed = await gh([
    "label",
    "list",
    ...repo,
    "--limit",
    "1000",
    "--json",
    "name",
  ]);
  const known = new Set(
    (JSON.parse(listed) as { name: string }[]).map((label) => label.name),
  );
  for (const label of labels.filter((one) => !known.has(one)))
    await gh(["label", "create", label, ...repo, "--color", "ededed"]);
  await gh([
    "issue",
    "edit",
    String(number),
    ...repo,
    ...labels.flatMap((label) => ["--add-label", label]),
  ]);
}

export async function removeIssueLabels(
  cli: Cli,
  repository: string,
  number: number,
  labels: string[],
): Promise<void> {
  const repo = ["--repo", repository];
  const gh = async (args: string[]) => answer(await cli.run(args));
  const read = JSON.parse(
    await gh(["issue", "view", String(number), ...repo, "--json", "labels"]),
  ) as { labels?: { name: string }[] };
  const carried = new Set((read.labels ?? []).map((label) => label.name));
  const off = labels.filter((label) => carried.has(label));
  if (off.length === 0) return;
  await gh([
    "issue",
    "edit",
    String(number),
    ...repo,
    ...off.flatMap((label) => ["--remove-label", label]),
  ]);
}

export async function describeLabel(
  cli: Cli,
  repository: string,
  label: string,
  about: string,
): Promise<void> {
  const repo = ["--repo", repository];
  answer(
    await cli.run(["label", "edit", label, ...repo, "--description", about]),
  );
}

export async function labelAbout(
  cli: Cli,
  repository: string,
  label: string,
): Promise<string | null> {
  const listed = answer(
    await cli.run([
      "label",
      "list",
      "--repo",
      repository,
      "--limit",
      "1000",
      "--json",
      "name,description",
    ]),
  );
  const all = JSON.parse(listed) as { name: string; description?: string }[];
  return all.find((one) => one.name === label)?.description ?? null;
}
