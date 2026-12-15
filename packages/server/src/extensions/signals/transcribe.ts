// Audio and video interviews are transcribed here, on this computer, with
// Whisper (whisper.cpp), never through a hosted service: they stay on the
// machine and cost nothing per minute. The audio track of a video is pulled
// out with ffmpeg first. The model, large-v3-turbo (about 1.6 GB, chosen for
// its accuracy with Italian and German), is downloaded once and kept.

import { execFile } from "node:child_process";
import {
  createWriteStream,
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
} from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { pipeline } from "node:stream/promises";
import { promisify } from "node:util";

import { Refused } from "../../refused.ts";

const run = promisify(execFile);

export const MODEL_FILE = "ggml-large-v3-turbo.bin";
const MODEL_ADDRESS = `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/${MODEL_FILE}`;
// The programs whisper.cpp comes as, newest name first.
const WHISPER = ["whisper-cli", "whisper-cpp"];
const AN_HOUR_MS = 3_600_000;

export type Transcriber = (
  file: string,
  // What is going on, for the interview's row: downloading, listening.
  say: (words: string) => void,
) => Promise<string>;

type Tools = {
  // Whether a program answers on this computer.
  has: (program: string) => Promise<boolean>;
  run: (program: string, args: string[]) => Promise<void>;
  // Brings the model file to its place.
  download: (to: string) => Promise<void>;
  models: string;
};

async function answers(program: string): Promise<boolean> {
  try {
    await run(program, ["--help"], { timeout: 10_000 });
    return true;
  } catch (error) {
    // A program that is there but dislikes --help still answered.
    return (error as { code?: unknown }).code !== "ENOENT";
  }
}

async function fetchModel(to: string): Promise<void> {
  const response = await fetch(MODEL_ADDRESS);
  if (!response.ok || !response.body)
    throw new Refused(
      `The Whisper model could not be downloaded (${String(response.status)}).`,
    );
  mkdirSync(join(to, ".."), { recursive: true });
  const part = `${to}.part`;
  await pipeline(response.body, createWriteStream(part));
  renameSync(part, to);
}

export const realTools = (): Tools => ({
  has: answers,
  run: async (program, args) => {
    await run(program, args, {
      timeout: AN_HOUR_MS,
      maxBuffer: 64 * 1024 * 1024,
    });
  },
  download: fetchModel,
  models:
    process.env.SOFTWARE_FACTORY_MODELS ??
    join(homedir(), ".software-factory", "models"),
});

async function whisperProgram(tools: Tools): Promise<string> {
  for (const one of WHISPER) if (await tools.has(one)) return one;
  throw new Refused(
    "Whisper is not installed on this computer. Install whisper.cpp (on a Mac: brew install whisper-cpp) and add the interview again.",
  );
}

export function whisperTranscriber(tools: Tools = realTools()): Transcriber {
  return async (file, say) => {
    if (!(await tools.has("ffmpeg")))
      throw new Refused(
        "ffmpeg is not installed on this computer, and Whisper needs it to read the sound (on a Mac: brew install ffmpeg).",
      );
    const whisper = await whisperProgram(tools);
    const model = join(tools.models, MODEL_FILE);
    if (!existsSync(model)) {
      say("Downloading the Whisper model, once (about 1.6 GB)");
      await tools.download(model);
    }
    say("Transcribing");
    const work = await mkdtemp(join(tmpdir(), "interview-"));
    try {
      const sound = join(work, "sound.wav");
      await tools.run("ffmpeg", [
        "-y",
        "-i",
        file,
        "-vn",
        "-ac",
        "1",
        "-ar",
        "16000",
        "-c:a",
        "pcm_s16le",
        sound,
      ]);
      const out = join(work, "said");
      await tools.run(whisper, [
        "-m",
        model,
        "-f",
        sound,
        "-l",
        "auto",
        // No earlier text as a hint for the next stretch: with it, one repeat
        // ("Yeah. Yeah.") feeds itself and a long recording loses its rest.
        "-mc",
        "0",
        "-nt",
        "-otxt",
        "-of",
        out,
      ]);
      return readFileSync(`${out}.txt`, "utf8").trim();
    } finally {
      await rm(work, { recursive: true, force: true });
    }
  };
}
