// Pictures the person puts in Sprocket's chat with their words (pasted,
// dropped or chosen), as in an exploration's chat: kept in the factory's
// kobble/support-pictures/ folder, which stays on this computer (the
// factory's .gitignore names it), with the message that carries them.
// Sprocket is told where they are and looks at them before it answers.

import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import {
  addToGitignore,
  IGNORED_SUPPORT_PICTURES,
  MOST_CHAT_PICTURES,
} from "@software-factory/core";

import { Refused } from "../refused.ts";

const PICTURE = /^data:image\/(png|jpeg|gif|webp);base64,([A-Za-z0-9+/=]+)$/;
// Up to 3.75 MB, as Claude takes pictures.
const MOST_BYTES = (5 * 1024 * 1024 * 3) / 4;
const NAME = /^[\da-f]{8}\.(png|jpg|gif|webp)$/;
const IGNORED = IGNORED_SUPPORT_PICTURES;

export class SupportPictures {
  private readonly factory: string;

  constructor(factory: string) {
    this.factory = factory;
  }

  private get folder(): string {
    return join(this.factory, IGNORED);
  }

  // The pictures a message brought, saved: their file names.
  save(body: unknown): string[] {
    const given = (body as { pictures?: unknown } | null)?.pictures;
    if (given === undefined) return [];
    if (!Array.isArray(given) || given.some((one) => typeof one !== "string"))
      throw new Refused("Only pictures can go in the chat.");
    if (given.length > MOST_CHAT_PICTURES)
      throw new Refused(
        `At most ${String(MOST_CHAT_PICTURES)} pictures in one message.`,
      );
    const bytes = (given as string[]).map((data) => {
      const found = PICTURE.exec(data);
      if (!found?.[1] || !found[2])
        throw new Refused("Only pictures can go in the chat.");
      const read = Buffer.from(found[2], "base64");
      if (read.length > MOST_BYTES)
        throw new Refused(
          "The picture is larger than 3.7 MB: take a smaller one.",
        );
      return { read, kind: found[1] === "jpeg" ? "jpg" : found[1] };
    });
    if (bytes.length === 0) return [];
    addToGitignore(this.factory, IGNORED);
    mkdirSync(this.folder, { recursive: true });
    return bytes.map(({ read, kind }) => {
      const name = `${randomUUID().slice(0, 8)}.${kind}`;
      writeFileSync(join(this.folder, name), read);
      return name;
    });
  }

  // The file of a picture said in the chat; none for any other name.
  file(name: string): string | null {
    if (!NAME.test(name)) return null;
    const file = join(this.folder, name);
    return existsSync(file) ? file : null;
  }

  // What Sprocket is told of them, with the person's words.
  line(names: string[]): string {
    const paths = names.flatMap((name) => {
      const file = this.file(name);
      return file ? [file] : [];
    });
    if (paths.length === 0) return "";
    const which =
      paths.length === 1 ? "a picture" : `${String(paths.length)} pictures`;
    return `\n\n(They put ${which} in their message: ${paths.join(", ")}. Read each file to see it before you answer.)`;
  }
}
