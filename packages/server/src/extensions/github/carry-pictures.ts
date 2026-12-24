// The pictures a card's text names by their path in the project go to GitHub
// with the card: attached to it (`gh --attach`, which puts the upload's
// address where the path was); what cannot be attached goes to the shared
// pictures branch and the card links there; what cannot go there either is
// said on the card. The hand-off always goes through.

import {
  isKeptPath,
  keptFile,
  pictureRefs,
  type PictureRef,
} from "../../cards/pictures.ts";
import { pushPictures } from "./pictures-branch.ts";

export type Carrying = {
  repository: string;
  project: string;
  // Writes the text where it is kept, attaching the files (paths from the
  // project's folder); refused when any could not be.
  write: (text: string, attach: string[]) => Promise<void>;
  // The text as it is kept now.
  read: () => Promise<string>;
};

// The kept pictures a text names by their path, each once.
const local = (text: string): PictureRef[] => [
  ...new Map(
    pictureRefs(text)
      .filter((one) => isKeptPath(one.target))
      .map((one) => [one.target, one]),
  ).values(),
];

export function carries(text: string): boolean {
  return local(text).length > 0;
}

const missing = ({ alt, target }: PictureRef) =>
  `**Missing drawing:** “${alt || "a picture"}” could not be put on this card. It is in the project, at \`${target}\`.`;

// `text` is written already; this puts its pictures with it.
export async function carryPictures(text: string, on: Carrying): Promise<void> {
  const refs = local(text);
  if (refs.length === 0) return;
  const files = refs
    .map((one) => one.target)
    .filter((path) => keptFile(on.project, path));
  // What did not upload is told by the text read back, whatever the command
  // said: some may have, when others failed.
  if (files.length > 0) await on.write(text, files).catch(() => {});
  const now = await on.read();
  const left = local(now);
  if (left.length === 0) return;
  const links = await pushPictures(
    on,
    left.map((one) => one.target).filter((path) => files.includes(path)),
  );
  const written = left.reduce((result, ref) => {
    const link = links.get(ref.target);
    const picture = `![${ref.alt}](${ref.target})`;
    return result.replaceAll(
      picture,
      link ? `![${ref.alt}](${link})` : missing(ref),
    );
  }, now);
  await on.write(written, []);
}
