// Interviews: raw material put in Signals (pasted text, a document, an audio
// recording, a video call). Each goes its way in the background: documents
// and text are read directly; audio and video are transcribed on this
// computer (transcribe.ts); then Sieve reads what was said and makes one
// signal of each thing (read-interview.ts), and goes through them so the
// things show grouped. The interview and what was said in it stay on this
// computer, like the signals.

import { saveInterviewFile } from "@software-factory/core";
import type { Interview, KobbleStore } from "@software-factory/core";
import { z } from "zod";

import type { SignalsPlug } from "../../plugs/signals.ts";
import { Refused } from "../../refused.ts";
import { mediumOf, readDocument } from "./documents.ts";
import type { Item } from "./read-interview.ts";
import type { Transcriber } from "./transcribe.ts";

// What an interview is called: the name it was given, else its file's, else
// what it is.
const titled = (title: string, file: string | undefined): string =>
  title || file || "Pasted text";

const newInterview = (
  id: string,
  now: Date,
  title: string,
  text: string,
  kept: { name: string; medium: Interview["medium"] } | null,
): Interview => ({
  id,
  title: titled(title, kept?.name),
  at: now.toISOString(),
  medium: kept?.medium ?? "text",
  file: kept?.name ?? null,
  state: "waiting",
  text,
  problem: null,
  signals: [],
});

const NOTHING = "Put in some text, or a file.";

// A file comes as a data address: its type (maybe none) and its bytes.
const DATA = /^data:[^,]*;base64,([A-Za-z0-9+/=]*)$/;

const addedSchema = z.object({
  title: z.string().trim().max(120).default(""),
  text: z.string().trim().default(""),
  file: z
    .object({ name: z.string().trim().min(1), data: z.string() })
    .optional(),
});

export type InterviewsOptions = {
  store: () => KobbleStore;
  transcribe: Transcriber;
  // Sieve reads what was said into separate items.
  read: (interview: { title: string; text: string }) => Promise<Item[]>;
  // Signals' plug: the signals made of it are kept there.
  report: SignalsPlug["report"];
  // Sieve goes through the new signals, grouping them.
  sort: () => Promise<void>;
  changed: () => void;
};

// An interview as the page shows it: what was said stays in the file, only
// what is being done and how many signals came of it go to the page.
export type InterviewView = Omit<Interview, "text" | "signals"> & {
  doing: string | null;
  signals: number;
};

export class Interviews {
  private readonly options: InterviewsOptions;
  // What each interview being worked on is doing right now.
  private readonly doing = new Map<string, string>();

  constructor(options: InterviewsOptions) {
    this.options = options;
  }

  // The interviews, the last first, with what is going on in each.
  view(): InterviewView[] {
    return this.options
      .store()
      .all("interviews")
      .reverse()
      .map(({ text: _text, signals, ...rest }) => ({
        ...rest,
        signals: signals.length,
        doing: this.doing.get(rest.id) ?? null,
      }));
  }

  // Puts one in: pasted text, or a file. It is kept at once and worked on
  // in the background; the answer is the interview as kept.
  add(body: unknown, now: Date = new Date()): Interview {
    const asked = addedSchema.safeParse(body);
    if (!asked.success) throw new Refused(NOTHING);
    const { text, file, title } = asked.data;
    const store = this.options.store();
    const id = store.nextId("interviews");
    const kept = file ? this.keep(store, id, file) : null;
    if (!kept && text === "") throw new Refused(NOTHING);
    const made = store.put(
      "interviews",
      newInterview(id, now, title, text, kept),
    );
    void this.work(id, kept?.path ?? null);
    return made;
  }

  private keep(
    store: KobbleStore,
    id: string,
    file: { name: string; data: string },
  ) {
    const medium = mediumOf(file.name);
    if (!medium)
      throw new Refused(
        `“${file.name}” is not a recording, a video or a document Sieve can read.`,
      );
    const found = DATA.exec(file.data);
    if (!found?.[1])
      throw new Refused("The file did not arrive whole: try again.");
    const bytes = Buffer.from(found[1], "base64");
    const path = saveInterviewFile(store.root, id, file.name, bytes);
    if (!path) throw new Refused("That file's name cannot be kept: rename it.");
    return { name: file.name, medium, path };
  }

  private put(id: string, over: Partial<Interview>): Interview {
    const store = this.options.store();
    const now = store.get("interviews", id);
    if (!now) throw new Refused(`There is no interview “${id}”.`);
    const next = store.put("interviews", { ...now, ...over });
    this.options.changed();
    return next;
  }

  // What was said in it: the text as it is, a document read, or a recording
  // transcribed here.
  private async said(id: string, path: string | null): Promise<string> {
    const interview = this.options.store().get("interviews", id);
    if (!path || !interview) return interview?.text ?? "";
    if (interview.medium === "document") return await readDocument(path);
    this.put(id, { state: "transcribing" });
    return await this.options.transcribe(path, (words) => {
      this.doing.set(id, words);
      this.options.changed();
    });
  }

  // Through its steps; a step that fails says why on the interview.
  private async work(id: string, path: string | null): Promise<void> {
    try {
      const said = await this.said(id, path);
      if (said === "")
        throw new Refused("There was nothing said in it to read.");
      this.doing.delete(id);
      this.put(id, { state: "reading", text: said });
      await this.makeSignals(id, said);
      await this.options.sort();
    } catch (error) {
      this.doing.delete(id);
      const why =
        error instanceof Refused
          ? error.message
          : `It stopped: ${String(error)}`;
      this.put(id, { state: "failed", problem: why });
    }
  }

  private async makeSignals(id: string, text: string): Promise<void> {
    const interview = this.options.store().get("interviews", id);
    if (!interview) return;
    const items = await this.options.read({ title: interview.title, text });
    const made = this.options.report(
      items.map((item) => ({
        type: item.type,
        source: "interview" as const,
        sourceId: id,
        customer: null,
        persona: null,
        at: interview.at,
        text: item.quote,
        status: "new" as const,
        to: null,
        interview: id,
        summary: item.summary,
        ...(item.area ? { area: item.area } : {}),
      })),
    );
    this.put(id, { state: "read", signals: made.map((one) => one.id) });
  }
}
