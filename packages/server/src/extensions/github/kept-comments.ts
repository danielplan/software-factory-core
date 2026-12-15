// A comment kept up to date on a GitHub issue (how a builder keeps its
// status on a card): rewritten in place through GitHub's updateIssueComment
// when this account wrote one the caller recognises, added when there is
// none. The comment's id is kept after the first lookup, so later edits
// read nothing. A kept comment can also be taken away again (`drop`).

import type { Cards } from "../../cards/cards.ts";
import { answer } from "../../github-cli.ts";
import type { Cli } from "../../github-cli.ts";
import type { IssueText } from "./issue-card.ts";

const UPDATE_COMMENT =
  "mutation($id: ID!, $body: String!) { updateIssueComment(input: {id: $id, body: $body}) { issueComment { id } } }";

const DELETE_COMMENT =
  "mutation($id: ID!) { deleteIssueComment(input: {id: $id}) { clientMutationId } }";

export class KeptComments {
  private readonly ids = new Map<number, string>();
  private readonly cli: Cli;
  private readonly repository: string;

  constructor(cli: Cli, repository: string) {
    this.cli = cli;
    this.repository = repository;
  }

  // The two ways the cards offer to handle a comment of this account.
  asCards(): Required<Pick<Cards, "keepComment" | "deleteComment">> {
    return {
      keepComment: (...args) => this.keep(...args),
      deleteComment: (...args) => this.drop(...args),
    };
  }

  async keep(
    number: number,
    text: string,
    replaces: (body: string) => boolean,
  ): Promise<void> {
    const known = this.ids.get(number);
    // GitHub allows editing only one's own comments, so the last match
    // found is this account's.
    const id = known ?? (await this.find(number, replaces));
    if (id) {
      try {
        await this.gh([
          "api",
          "graphql",
          "-f",
          `query=${UPDATE_COMMENT}`,
          "-f",
          `id=${id}`,
          "-f",
          `body=${text}`,
        ]);
        this.ids.set(number, id);
        return;
      } catch (error) {
        this.ids.delete(number);
        if (known === undefined) throw error;
      }
    }
    await this.gh([
      "issue",
      "comment",
      String(number),
      "--repo",
      this.repository,
      "--body",
      text,
    ]);
  }

  // Takes away the last comment this account wrote for which `matches` says
  // yes (GitHub lets an account delete only its own); nothing when there is
  // none.
  async drop(
    number: number,
    matches: (body: string) => boolean,
  ): Promise<void> {
    const id = await this.find(number, matches);
    // The kept id may be this very comment: never edit a deleted one.
    this.ids.delete(number);
    if (!id) return;
    await this.gh([
      "api",
      "graphql",
      "-f",
      `query=${DELETE_COMMENT}`,
      "-f",
      `id=${id}`,
    ]);
  }

  private async find(
    number: number,
    replaces: (body: string) => boolean,
  ): Promise<string | undefined> {
    const read = JSON.parse(
      await this.gh([
        "issue",
        "view",
        String(number),
        "--repo",
        this.repository,
        "--json",
        "comments",
      ]),
    ) as IssueText;
    return read.comments.findLast((c) => c.id && replaces(c.body))?.id;
  }

  private async gh(args: string[]): Promise<string> {
    return answer(await this.cli.run(args));
  }
}
