// A card read with no reading of the board to go by (a command started
// fresh): its facts come from its issue and its column is asked for this
// card alone, so the whole board is not read, page after page, for one card.

import type { Card, CardDetail, Related } from "../../cards/cards.ts";
import type { Cli } from "../../github-cli.ts";
import { OverLimit, Refused, Slow } from "../../refused.ts";
import { type PlaceNow, placeNow, stageOf } from "./card-place.ts";
import {
  detailOf,
  type Issue,
  ISSUE_FIELDS,
  type IssueText,
  offBoard,
} from "./issue-card.ts";
import type { GitHubBoard } from "./cards.ts";
import { relationsOf } from "./relations.ts";
import type { SeenBoard } from "./seen-board.ts";

export type AloneIssue = Issue & IssueText & { updatedAt?: string };

export type Alone = {
  cli: Cli;
  board: GitHubBoard;
  seen: SeenBoard;
  issue: (number: number, fields: string) => Promise<AloneIssue>;
  // The whole board, read once for all who ask while it is read.
  readBoard: () => Promise<unknown>;
};

// The card, asked about alone. Only one GitHub puts on no board is looked
// for in the whole board's list.
export async function showAlone(
  on: Alone,
  number: number,
): Promise<CardDetail> {
  const fields = `${ISSUE_FIELDS},updatedAt,createdAt,body,author,comments`;
  const reading = on.issue(number, fields).catch((error: unknown) => {
    throw noSuchCard(number, error);
  });
  const [issue, at, related] = await Promise.all([
    reading,
    whereAlone(on.cli, on.board, number),
    // A number with no issue: the issue's reading says so.
    relationsOf(on.cli, on.board.repository, number).catch(
      async (error: unknown) => {
        await reading;
        throw error;
      },
    ),
  ]);
  const card = at
    ? cardAlone(on.board, number, issue, at, related.dependsOn)
    : await unplaced(on, number, issue);
  return detailOf(card, issue, related);
}

// A recent reading of the board that lacks the card is not read again.
async function unplaced(
  on: Alone,
  number: number,
  issue: AloneIssue,
): Promise<Card> {
  if (!on.seen.fresh()) await on.readBoard();
  return on.seen.card(number) ?? offBoard(number, issue);
}

// Where the card is; none also when GitHub cannot say for this number (a
// pull request's), which the issue's own reading then judges.
async function whereAlone(
  cli: Cli,
  board: GitHubBoard,
  number: number,
): Promise<PlaceNow | null> {
  try {
    return await placeNow(cli, board, number);
  } catch (error) {
    const passing = error instanceof OverLimit || error instanceof Slow;
    if (error instanceof Refused && !passing) return null;
    throw error;
  }
}

// GitHub's refusal of a number no issue has, in the board's words.
function noSuchCard(number: number, error: unknown): unknown {
  if (!(error instanceof Refused)) return error;
  if (!/Could not resolve to an? (issue|Issue)/.test(error.message))
    return error;
  return new Refused(`There is no card #${String(number)} on the board.`);
}

// The card as the board would list it, from its issue and its place; one the
// board's list leaves out (archived, or without the factory's label) is
// outside every column.
function cardAlone(
  board: GitHubBoard,
  number: number,
  issue: AloneIssue,
  at: PlaceNow,
  dependsOn: Related[],
): Card {
  const card = offBoard(number, issue);
  const labelled = board.label === "*" || card.labels.includes(board.label);
  if (at.archived || !labelled) return card;
  return {
    ...card,
    stage: stageOf(board.stages, at.column),
    column: at.column,
    closed: at.closed,
    waitsFor: dependsOn.filter((one) => !one.closed).map((one) => one.number),
    ...(issue.updatedAt ? { changedAt: issue.updatedAt } : {}),
  };
}
