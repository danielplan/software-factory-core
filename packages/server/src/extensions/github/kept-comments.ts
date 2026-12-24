// A comment kept up to date on a GitHub issue (how a builder keeps its
// status on a card): rewritten in place through GitHub's updateIssueComment
// when this account wrote one the caller recognises, added when there is
// none. The comment's id is kept after the first lookup, so later edits
// read nothing; a card has more than one kind of kept comment (the status,
// a wait), so an id is used only for the kind it was found for.

import type { Cards } from "../../cards/cards.ts";
import { answer } from "../../github-cli.ts";
import type { Cli } from "../../github-cli.ts";
import type { IssueText } from "./issue-card.ts";

const UPDATE_COMMENT =
  "mutation($id: ID!, $body: String!) { updateIssueComment(input: {id: $id, body: $body}) { issueComment { id } } }";

export class KeptComments {
  private readonly ids = new Map<number, { id: string; body: string }[]>();
  private readonly cli: Cli;
  private readonly repository: string;

  constructor(cli: Cli, repository: string) {
    this.cli = cli;
    this.repository = repository;
  }

  // The way the cards offer to handle a comment of this account.
  asCards(): Required<Pick<Cards, "keepComment">> {
    return { keepComment: (...args) => this.keep(...args) };
  }

  async keep(
    number: number,
    text: string,
    replaces: (body: string) => boolean,
  ): Promise<void> {
    const kept = this.ids.get(number) ?? [];
    const known = kept.find((one) => replaces(one.body))?.id;
    const others = kept.filter((one) => !replaces(one.body));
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
        this.ids.set(number, [...others, { id, body: text }]);
        return;
      } catch (error) {
        this.ids.set(number, others);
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
