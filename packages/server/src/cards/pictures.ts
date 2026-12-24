// A card's pictures (the agreed drawings, what Sieve saw) as files an agent
// can open. The card names them by a path in the project, by an address the
// board keeps them at (an attachment, the shared pictures branch), or both
// over time; an agent can open none of the addresses itself, so whoever
// starts it fetches them into its folder first.

import {
  existsSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { extname, isAbsolute, join, relative, sep } from "node:path";

import { FACTORY_FOLDER, KOBBLE_FOLDER } from "@software-factory/core";

import type { Cards } from "./cards.ts";

export type PictureRef = { alt: string; target: string };

// A picture the card names, and its file; none when it could not be had.
export type CardPictureFile = { title: string; file: string | null };

const MARKDOWN = /!\[([^\]]*)\]\(([^)\s]+)\)/g;
const HTML = /<img\b[^>]*?\bsrc="([^"]+)"[^>]*>/g;
const PICTURE = /\.(png|jpe?g|gif|webp|svg)$/i;
// Where the factory keeps the pictures a card carries.
const KEPT = `${FACTORY_FOLDER}/${KOBBLE_FOLDER}/`;
const ATTACHMENT =
  /^https:\/\/(github\.com\/user-attachments\/assets\/|user-images\.githubusercontent\.com\/)/;
const BLOB = /^https:\/\/github\.com\/[^/]+\/[^/]+\/blob\/([^/]+)\/([^?#]+)/;

export function pictureRefs(text: string): PictureRef[] {
  return [
    ...[...text.matchAll(MARKDOWN)].map(([, alt = "", target = ""]) => ({
      alt,
      target,
    })),
    ...[...text.matchAll(HTML)].map(([, target = ""]) => ({
      alt: "",
      target,
    })),
  ];
}

// A kept picture named by its path in the project.
export function isKeptPath(target: string): boolean {
  return target.startsWith(KEPT) && PICTURE.test(target);
}

// The commit and path of a kept picture named by its page on the code host.
export function blobOf(target: string): { at: string; path: string } | null {
  const [, at, path] = BLOB.exec(target) ?? [];
  return at && path && isKeptPath(path) ? { at, path } : null;
}

// Whether a file that is there really is in the project's factory folder,
// past any link: nothing else of the project is given out as a picture.
export function inFactory(project: string, file: string): boolean {
  const root = realpathSync(join(project, FACTORY_FOLDER));
  const inside = relative(root, realpathSync(file));
  return !(
    inside === ".." ||
    inside.startsWith(`..${sep}`) ||
    isAbsolute(inside)
  );
}

// The picture's file in the project; none when there is none, or a link
// leads out of the factory's folder.
export function keptFile(project: string, path: string): string | null {
  const file = join(project, path);
  if (!existsSync(file) || !statSync(file).isFile()) return null;
  return inFactory(project, file) ? file : null;
}

// The path in this project a target points at, when it needs no fetching:
// the path itself, or the address cards carried before, on the default
// branch.
function localPath(target: string): string | null {
  if (isKeptPath(target)) return target;
  const blob = blobOf(target);
  return blob?.at === "HEAD" ? blob.path : null;
}

// Whether the card's picture is one to fetch for the agent.
function wanted(target: string): boolean {
  return isKeptPath(target) || ATTACHMENT.test(target) || !!blobOf(target);
}

type Read = {
  number: number;
  body: string;
  comments?: { body: string }[];
};

// The card's pictures, each written into `into`, numbered so names never
// meet.
export async function cardPictures(
  cards: Pick<Cards, "readPictures">,
  project: string,
  card: Read,
  into: string,
): Promise<CardPictureFile[]> {
  const texts = [card.body, ...(card.comments ?? []).map((one) => one.body)];
  const refs = new Map(
    texts
      .flatMap(pictureRefs)
      .filter((one) => wanted(one.target))
      .map((one) => [one.target, one]),
  );
  const remote = [...refs.keys()].filter((target) => !localPath(target));
  const fetched = await (remote.length > 0
    ? cards.readPictures?.(card.number, remote).catch(() => [])
    : undefined);
  const read = (target: string): Buffer | null => {
    const path = localPath(target);
    if (!path) return fetched?.[remote.indexOf(target)] ?? null;
    const file = keptFile(project, path);
    return file ? readFileSync(file) : null;
  };
  return [...refs.values()].map(({ alt, target }, at) => {
    const title = alt || `picture ${String(at + 1)}`;
    const bytes = read(target);
    if (!bytes) return { title, file: null };
    mkdirSync(into, { recursive: true });
    const type = extname(target.split("?")[0] ?? "") || ".png";
    const file = join(into, `${String(at + 1)}${type}`);
    writeFileSync(file, bytes);
    return { title, file };
  });
}

// Where a card's pictures go in a folder an agent works in (git ignores the
// factory's scratch folder).
export function pictureFolder(folder: string, card: number): string {
  return join(
    folder,
    FACTORY_FOLDER,
    "scratch",
    "card-pictures",
    `issue-${String(card)}`,
  );
}

// What an agent is told of them; nothing when the card has none.
export function picturesSection(found: CardPictureFile[]): string {
  if (found.length === 0) return "";
  const lines = found.map((one) =>
    one.file
      ? `- “${one.title}”: \`${one.file}\``
      : `- Not there: “${one.title}” could not be fetched. Go by the card's words, and say you did not see it.`,
  );
  return `## The card's pictures

The card's drawings and screenshots are saved on this computer: open them with Read from these paths, never from their address in the card.

${lines.join("\n")}`;
}
