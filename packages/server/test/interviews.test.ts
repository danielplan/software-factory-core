import assert from "node:assert/strict";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { KobbleSignal, KobbleStore } from "@software-factory/core";

import { mediumOf, wordsOfDocx } from "../src/extensions/signals/documents.ts";
import { Interviews } from "../src/extensions/signals/interviews.ts";
import { itemsOf } from "../src/extensions/signals/read-interview.ts";
import {
  MODEL_FILE,
  whisperTranscriber,
} from "../src/extensions/signals/transcribe.ts";
import { signalsOffer } from "../src/extensions/signals/offer.ts";
import { acme } from "./sort-fixture.ts";

// An interview is raw material: text and documents are read directly, audio
// and video are transcribed on this computer, and Sieve makes a signal of
// each thing said in it, naming the interview as their source.

const ITEMS = [
  {
    quote: "I never find the export…",
    summary: "Export is hard to find",
    type: "feedback" as const,
    area: "Export",
  },
  {
    quote: "It crashed when I pressed save.",
    summary: "Saving crashes",
    type: "bug" as const,
    area: null,
  },
];

function interviewsOn(
  store: KobbleStore,
  over: Partial<ConstructorParameters<typeof Interviews>[0]> = {},
) {
  const sorted: string[] = [];
  const interviews = new Interviews({
    store: () => store,
    transcribe: () => Promise.resolve("Transcribed: the export is hidden."),
    read: () => Promise.resolve(ITEMS),
    report: signalsOffer(
      () => store,
      () => null,
    ).report,
    sort: () => {
      sorted.push("sorted");
      return Promise.resolve();
    },
    changed: () => undefined,
    ...over,
  });
  return { interviews, sorted };
}

async function done(interviews: Interviews, id: string) {
  for (let i = 0; i < 200; i++) {
    const found = interviews.view().find((one) => one.id === id);
    if (found && ["read", "failed"].includes(found.state)) return found;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  throw new Error("The interview did not settle.");
}

test("pasted text yields several signals that name the interview as their source", async () => {
  const { store } = acme();
  const { interviews, sorted } = interviewsOn(store);
  const added = interviews.add({
    title: "Interview with Anna",
    text: "I never find the export…",
  });
  assert.equal(added.state, "waiting");
  const read = await done(interviews, added.id);
  assert.equal(read.state, "read");
  const made = store
    .all("signals")
    .filter((one: KobbleSignal) => one.interview === added.id);
  assert.deepEqual(
    made.map((one) => [one.source, one.type, one.summary, one.area ?? null]),
    [
      ["interview", "feedback", "Export is hard to find", "Export"],
      ["interview", "bug", "Saving crashes", null],
    ],
  );
  assert.equal(read.signals, made.length);
  assert.deepEqual(
    store.get("interviews", added.id)?.signals,
    made.map((one) => one.id),
  );
  // Sieve goes through them, so they show grouped.
  assert.deepEqual(sorted, ["sorted"]);
});

test("audio is transcribed first and says what it is doing; a failure says why on the interview", async () => {
  const { store } = acme();
  const heard: string[] = [];
  const { interviews } = interviewsOn(store, {
    transcribe: (_file, say) => {
      say("Transcribing");
      heard.push(interviews.view()[0]?.doing ?? "");
      return Promise.resolve("The export is hidden.");
    },
  });
  const data = `data:audio/mpeg;base64,${Buffer.from("sound").toString("base64")}`;
  const added = interviews.add({ file: { name: "anna.mp3", data } });
  assert.equal(added.medium, "audio");
  await done(interviews, added.id);
  assert.equal(
    store.get("interviews", added.id)?.text,
    "The export is hidden.",
  );
  assert.deepEqual(heard, ["Transcribing"]);

  const broken = interviewsOn(store, {
    transcribe: () => Promise.reject(new (class extends Error {})("boom")),
  });
  const bad = broken.interviews.add({ file: { name: "marco.m4a", data } });
  const failed = await done(broken.interviews, bad.id);
  assert.equal(failed.state, "failed");
  assert.match(failed.problem ?? "", /It stopped: Error: boom/);
  assert.deepEqual(store.get("interviews", bad.id)?.signals, []);
});

test("what cannot be put in is refused in words", () => {
  const { store } = acme();
  const { interviews } = interviewsOn(store);
  assert.throws(() => interviews.add({}), /Put in some text, or a file/);
  assert.throws(
    () =>
      interviews.add({ file: { name: "x.exe", data: "data:;base64,AA==" } }),
    /not a recording, a video or a document/,
  );
});

test("a file's kind is told by its ending; a Word document's words are its paragraphs", () => {
  assert.deepEqual(
    ["a.mp3", "a.MOV", "a.docx", "a.pdf", "a.txt", "a.exe"].map(mediumOf),
    ["audio", "video", "document", "document", "document", null],
  );
  assert.equal(
    wordsOfDocx(
      "<w:p><w:r><w:t>One &amp; two</w:t></w:r></w:p><w:p><w:t>Three</w:t></w:p>",
    ),
    "One & two\nThree",
  );
});

test("Sieve's items are read from its answer; a wish is a request in the records", () => {
  const items = itemsOf(
    'Here: {"items":[{"quote":"Dark mode please","summary":"Wants dark mode","type":"wish","area":"Look"}]}',
  );
  assert.deepEqual(items, [
    {
      quote: "Dark mode please",
      summary: "Wants dark mode",
      type: "request",
      area: "Look",
    },
  ]);
  assert.throws(() => itemsOf("no"), /could not be understood/);
});

test("Whisper runs here: the sound is pulled out with ffmpeg, the model is downloaded once, nothing leaves the computer", async () => {
  const models = mkdtempSync(join(tmpdir(), "models-"));
  const calls: string[] = [];
  const tools = {
    models,
    has: (program: string) => Promise.resolve(program !== "whisper-cli"),
    run: (program: string, args: string[]) => {
      calls.push(program);
      // whisper-cpp writes <of>.txt
      const at = args.indexOf("-of");
      const of = at < 0 ? undefined : args[at + 1];
      if (of) writeFileSync(`${of}.txt`, " The export is hidden. \n");
      return Promise.resolve();
    },
    download: (to: string) => {
      calls.push("download");
      writeFileSync(to, "model");
      return Promise.resolve();
    },
  };
  const said: string[] = [];
  const text = await whisperTranscriber(tools)(
    join(models, "anna.mp4"),
    (words) => said.push(words),
  );
  assert.equal(text, "The export is hidden.");
  // whisper-cpp is the program here (whisper-cli is not installed).
  assert.deepEqual(calls, ["download", "ffmpeg", "whisper-cpp"]);
  assert.match(said[0] ?? "", /Downloading the Whisper model, once/);
  assert.ok(existsSync(join(models, MODEL_FILE)));
  // The second time the model is there already.
  calls.length = 0;
  await whisperTranscriber(tools)(join(models, "marco.mp3"), () => undefined);
  assert.deepEqual(calls, ["ffmpeg", "whisper-cpp"]);

  await assert.rejects(
    whisperTranscriber({ ...tools, has: () => Promise.resolve(false) })(
      join(models, "a.mp3"),
      () => undefined,
    ),
    /ffmpeg is not installed/,
  );
  await assert.rejects(
    whisperTranscriber({
      ...tools,
      has: (p) => Promise.resolve(p === "ffmpeg"),
    })(join(models, "a.mp3"), () => undefined),
    /Whisper is not installed/,
  );
});

test("Whisper is not fed its earlier text as a hint (-mc 0), so a repeat cannot feed itself through a long recording", async () => {
  const models = mkdtempSync(join(tmpdir(), "models-"));
  writeFileSync(join(models, MODEL_FILE), "model");
  let args: string[] = [];
  const tools = {
    models,
    has: () => Promise.resolve(true),
    run: (program: string, given: string[]) => {
      if (program === "whisper-cli") {
        args = given;
        writeFileSync(`${given[given.indexOf("-of") + 1] ?? ""}.txt`, "Hi.");
      }
      return Promise.resolve();
    },
    download: () => Promise.resolve(),
  };
  await whisperTranscriber(tools)(join(models, "a.mp3"), () => undefined);
  assert.equal(args[args.indexOf("-mc") + 1], "0");
});
