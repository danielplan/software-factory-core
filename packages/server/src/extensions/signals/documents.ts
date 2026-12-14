// A document put in as an interview is read directly, on this computer:
// plain text, Markdown, subtitles and the like as they are; a Word document
// from its text; a PDF with `pdftotext` when this computer has it.

import { execFile } from "node:child_process";
import { readFileSync } from "node:fs";
import { extname } from "node:path";
import { promisify } from "node:util";

import { Refused } from "../../refused.ts";

const run = promisify(execFile);
const MOST_BUFFER = 64 * 1024 * 1024;

const PLAIN = new Set([".txt", ".md", ".markdown", ".csv", ".srt", ".vtt"]);
export const AUDIO = new Set([
  ".mp3",
  ".m4a",
  ".wav",
  ".ogg",
  ".opus",
  ".flac",
  ".aac",
]);
export const VIDEO = new Set([".mp4", ".mov", ".webm", ".mkv", ".m4v"]);
const DOCUMENT = new Set([...PLAIN, ".docx", ".pdf"]);

// How a file is put in: by its ending.
export function mediumOf(name: string): "audio" | "video" | "document" | null {
  const ending = extname(name).toLowerCase();
  if (AUDIO.has(ending)) return "audio";
  if (VIDEO.has(ending)) return "video";
  return DOCUMENT.has(ending) ? "document" : null;
}

// The words of a Word document: its paragraphs, one per line.
export function wordsOfDocx(xml: string): string {
  return xml
    .replaceAll("</w:p>", "\n")
    .replaceAll(/<[^<>]*>/g, "")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&apos;", "'")
    .replaceAll("&amp;", "&")
    .trim();
}

export async function readDocument(file: string): Promise<string> {
  const ending = extname(file).toLowerCase();
  if (PLAIN.has(ending)) return readFileSync(file, "utf8").trim();
  try {
    if (ending === ".docx") {
      const { stdout } = await run("unzip", ["-p", file, "word/document.xml"], {
        maxBuffer: MOST_BUFFER,
      });
      return wordsOfDocx(stdout);
    }
    if (ending === ".pdf") {
      const { stdout } = await run("pdftotext", ["-layout", file, "-"], {
        maxBuffer: MOST_BUFFER,
      });
      return stdout.trim();
    }
  } catch {
    throw new Refused(
      ending === ".pdf"
        ? "This computer cannot read a PDF yet: install pdftotext (poppler), or paste the text instead."
        : "That document could not be read: paste its text instead.",
    );
  }
  throw new Refused(`A ${ending || "file"} is not a document Sieve can read.`);
}
