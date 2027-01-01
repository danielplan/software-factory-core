// A card read from its issue: its text and comments, and, for one the
// board no longer lists (closed, or merged into another), the card itself,
// so a card that points to it can still be read whole.

import { keptIn } from "@software-factory/core";

import { type Card, type CardDetail, planOf } from "../../cards/cards.ts";

export type IssueText = {
  body: string;
  createdAt?: string;
  author?: { login: string } | null;
  comments: {
    // GitHub's id of the comment, which an edit names.
    id?: string;
    author: { login: string } | null;
    body: string;
    createdAt: string;
  }[];
};

export function detailOf(
  card: Card,
  read: IssueText,
  related: Pick<CardDetail, "dependsOn" | "neededBy">,
): CardDetail {
  return {
    ...card,
    body: read.body,
    ...(read.author?.login ? { author: read.author.login } : {}),
    ...(read.createdAt ? { createdAt: read.createdAt } : {}),
    agreed: planOf(read.body) !== null,
    kept: keptIn(read.body),
    ...related,
    comments: read.comments.map((c) => ({
      author: c.author?.login ?? "",
      body: c.body,
      at: c.createdAt,
    })),
  };
}

export type Issue = {
  title: string;
  state: string;
  url: string;
  labels: { name: string }[];
};

export const ISSUE_FIELDS = "title,state,url,labels";

export function offBoard(number: number, issue: Issue): Card {
  const closed = issue.state !== "OPEN";
  return {
    number,
    title: issue.title,
    stage: null,
    column: closed ? "closed, not on the board" : "not on the board",
    url: issue.url,
    labels: issue.labels.map((label) => label.name),
    closed,
    waitsFor: [],
  };
}
