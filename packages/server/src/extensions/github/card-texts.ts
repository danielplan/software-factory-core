// What a card's text and comments are written with: the pictures they name
// by their path go to GitHub with them (carry-pictures.ts). Nothing that
// goes wrong with a picture stops what wrote the text.

import { carries, carryPictures, type Carrying } from "./carry-pictures.ts";

type Gh = (args: string[]) => Promise<string>;

export type CardTexts = {
  // A new comment on the card.
  comment: (number: number, text: string) => Promise<void>;
  // The pictures of a card's text that was just written.
  body: (number: number, text: string) => Promise<void>;
};

type Issue = {
  body: string;
  comments: { body: string; viewerDidAuthor?: boolean }[];
};

// `project`: its folder, where the pictures are; none: the texts are written
// as they come.
export function cardTexts(
  gh: Gh,
  repository: string,
  project: string | undefined,
): CardTexts {
  const repo = ["--repo", repository];
  const issue = async (number: number, field: keyof Issue) =>
    JSON.parse(
      await gh(["issue", "view", String(number), ...repo, "--json", field]),
    ) as Issue;
  const carry = async (
    text: string,
    on: Pick<Carrying, "write" | "read">,
  ): Promise<void> => {
    if (!project || !carries(text)) return;
    await carryPictures(text, { repository, project, ...on }).catch(() => {});
  };
  const writing =
    (command: string[]) => async (body: string, files: string[]) => {
      const attach = files.flatMap((path) => ["--attach", path]);
      await gh([...command, "--body", body, ...attach]);
    };
  return {
    comment: async (number, text) => {
      const comment = ["issue", "comment", String(number), ...repo];
      await gh([...comment, "--body", text]);
      await carry(text, {
        write: writing([...comment, "--edit-last"]),
        read: async () =>
          (await issue(number, "comments")).comments.findLast(
            (one) => one.viewerDidAuthor,
          )?.body ?? "",
      });
    },
    body: (number, text) =>
      carry(text, {
        write: writing(["issue", "edit", String(number), ...repo]),
        read: async () => (await issue(number, "body")).body,
      }),
  };
}
