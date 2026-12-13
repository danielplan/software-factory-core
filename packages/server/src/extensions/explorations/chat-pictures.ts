// Pictures the team puts in the chat with their words (pasted, dropped or
// chosen): kept in the exploration's pictures/ folder, as the board's are,
// with the message that carries them; Doodle is told where they are, to
// look at them, and to say in words what one shows when a change it builds
// comes from it (the build works in its own copy and does not see it).

import { type KobbleStore, MOST_CHAT_PICTURES } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { savePictureData } from "./board-pictures.ts";

// The pictures a message brought, saved: their file names.
export function savedChatPictures(
  store: KobbleStore,
  id: string,
  body: unknown,
): string[] {
  const given = (body as { pictures?: unknown } | null)?.pictures;
  if (given === undefined) return [];
  if (!Array.isArray(given) || given.some((one) => typeof one !== "string"))
    throw new Refused("Only pictures can go in the chat.");
  if (given.length > MOST_CHAT_PICTURES)
    throw new Refused(
      `At most ${String(MOST_CHAT_PICTURES)} pictures in one message.`,
    );
  return (given as string[]).map((data) => savePictureData(store, id, data));
}

// What Doodle is told of them, with the person's words.
export function picturesLine(
  store: KobbleStore,
  id: string,
  pictures: string[],
): string {
  const paths = pictures.flatMap((name) => {
    const file = store.ownFile(id, "pictures", name);
    return file ? [file] : [];
  });
  if (paths.length === 0) return "";
  const which =
    paths.length === 1 ? "a picture" : `${String(paths.length)} pictures`;
  return `\n\n(They put ${which} in their message: ${paths.join(", ")}. Read each file to see it before you answer. When you build a change that comes from a picture, say in the change what the picture shows, in words: your build works in its own copy and does not see it.)`;
}

// What a person's words bring besides themselves: the things they attached
// from the board and the pictures they put in the chat.
export function broughtLine(
  store: KobbleStore,
  id: string,
  attached: string[],
  pictures: string[],
): string {
  const board = store.board(id);
  const named = attached.flatMap((thing) => {
    const found = board.things.find((one) => one.id === thing);
    return found ? [`${found.kind} ${found.id}`] : [];
  });
  const things =
    named.length > 0
      ? `\n\n(They attached, from the board: ${named.join(", ")}.)`
      : "";
  return things + picturesLine(store, id, pictures);
}
