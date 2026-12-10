// The items of a GitHub board as its GraphQL API answers them: each with
// its Status column and, when it is an issue, the issue.

import { STAGES, type StageMap } from "../../api.ts";
import type { Card } from "../../cards/cards.ts";
import { Refused } from "../../refused.ts";

type Issue = {
  number: number;
  title: string;
  url: string;
  repository: string;
  labels: string[];
  closed: boolean;
  waitsFor: number[];
  changedAt: string;
};
export type Item = { id: string; status: string; issue: Issue | null };

// One page of the board's items: a board shows at most 100 at a time, so
// the next page starts after the last one read (`after`).
const itemsAfter = (after: string | null) =>
  `id items(${after ? "first: 100, after: " + JSON.stringify(after) : "first: 100"}) { pageInfo { hasNextPage endCursor } nodes { id
  fieldValueByName(name: "Status") { ... on ProjectV2ItemFieldSingleSelectValue { name } }
  content { ... on Issue { number title url state updatedAt repository { nameWithOwner } labels(first: 20) { nodes { name } } blockedBy(first: 20) { nodes { number state } } } } } }`;

type Node = {
  id: string;
  fieldValueByName: { name?: string } | null;
  content: {
    number?: number;
    title?: string;
    url?: string;
    state?: string;
    updatedAt?: string;
    repository?: { nameWithOwner: string };
    labels?: { nodes: { name: string }[] };
    blockedBy?: { nodes: { number: number; state: string }[] };
  } | null;
};
export type ProjectAnswer = {
  data?: {
    rateLimit?: { limit: number; remaining: number; resetAt: string } | null;
    repositoryOwner?: {
      projectV2?: {
        id: string;
        items: {
          nodes: Node[];
          pageInfo?: { hasNextPage: boolean; endCursor: string | null };
        };
      } | null;
    };
  };
};

export function itemOf(node: Node): Item {
  return {
    id: node.id,
    status: node.fieldValueByName?.name ?? "",
    issue: issueOf(node.content),
  };
}

function issueOf(content: Node["content"]): Issue | null {
  if (content?.number === undefined) return null;
  return {
    number: content.number,
    title: content.title ?? "",
    url: content.url ?? "",
    repository: content.repository?.nameWithOwner ?? "",
    labels: content.labels?.nodes.map((l) => l.name) ?? [],
    closed: content.state === "CLOSED",
    changedAt: content.updatedAt ?? "",
    waitsFor: (content.blockedBy?.nodes ?? [])
      .filter((b) => b.state !== "CLOSED")
      .map((b) => b.number),
  };
}

// What GitHub still lets this account ask in the hour (its GraphQL points),
// as the board's own reading tells it, and when that fills up again.
export type Budget = { left: number; of: number; resets: Date };

export type Project = { id: string; items: Item[]; budget: Budget | null };

// The board's id and all its items, each with its column and issue, read a
// page of 100 at a time, and what GitHub still lets the account ask (read
// with the board, at no cost).
export async function readProject(
  gh: (args: string[]) => Promise<string>,
  owner: string,
  board: number,
): Promise<Project> {
  const number = String(board);
  const items: Item[] = [];
  let budget: Budget | null = null;
  for (let after: string | null = null; ;) {
    const page = itemsAfter(after);
    const read = JSON.parse(
      await gh([
        "api",
        "graphql",
        "-f",
        `query={ rateLimit { limit remaining resetAt } repositoryOwner(login: ${JSON.stringify(owner)}) { ... on User { projectV2(number: ${number}) { ${page} } } ... on Organization { projectV2(number: ${number}) { ${page} } } } }`,
      ]),
    ) as ProjectAnswer;
    const found = read.data?.repositoryOwner?.projectV2;
    if (!found) throw new Refused(`There is no board ${number} of ${owner}.`);
    items.push(...found.items.nodes.map(itemOf));
    budget = budgetOf(read.data?.rateLimit) ?? budget;
    const next = found.items.pageInfo;
    if (!next?.hasNextPage || !next.endCursor)
      return { id: found.id, items, budget };
    after = next.endCursor;
  }
}

function budgetOf(
  limit: NonNullable<ProjectAnswer["data"]>["rateLimit"],
): Budget | null {
  if (!limit) return null;
  const resets = new Date(limit.resetAt);
  if (Number.isNaN(resets.getTime())) return null;
  return { left: limit.remaining, of: limit.limit, resets };
}

// The item as a card of the board's repository (and carrying its label,
// unless it takes in every card); null when it is not one.
export function cardOf(
  item: Item,
  board: { repository: string; label: string; stages: StageMap },
): Card | null {
  const { issue } = item;
  if (issue?.repository !== board.repository) return null;
  if (board.label !== "*" && !issue.labels.includes(board.label)) return null;
  return {
    number: issue.number,
    title: issue.title,
    stage: STAGES.find((stage) => board.stages[stage] === item.status) ?? null,
    column: item.status,
    url: issue.url,
    labels: issue.labels,
    closed: issue.closed,
    waitsFor: issue.waitsFor,
    changedAt: issue.changedAt,
  };
}
