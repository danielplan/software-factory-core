// Where an interview's uploaded file is kept on this computer. Apart from
// interview.ts, which the page reads too and so holds no file access.

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

// Where an interview's uploaded file (a recording, a video, a document) is
// kept on this computer, beside the signals: <kobble folder>/signals/
// interviews/files/<id>/<name>.
const FILE_NAME = /^\w[\w. -]*$/;
const ID = /^I-\d{4,}$/;

function fileOf(root: string, id: string, name: string): string | null {
  if (!ID.test(id) || !FILE_NAME.test(name)) return null;
  return join(root, "signals", "interviews", "files", id, name);
}

// Writes the file and says where; null when the name is not one it keeps.
export function saveInterviewFile(
  root: string,
  id: string,
  name: string,
  bytes: Uint8Array,
): string | null {
  const file = fileOf(root, id, name);
  if (!file) return null;
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, bytes);
  return file;
}

export function interviewFile(
  root: string,
  id: string,
  name: string,
): string | null {
  const file = fileOf(root, id, name);
  return file && existsSync(file) ? file : null;
}
