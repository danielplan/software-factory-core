// The steps a coach takes between its words (a tool, reading the code),
// kept in its words where they happened, so the person sees what it did
// while it talked. A step is a comment (STEP_MARK): the page shows it as a
// small line of its own, in the person's language, from its name; Markdown
// shows nothing of it anywhere else. Reading and searching is one step,
// "read"; changing a file is "edit" and a command "run" (Doodle building a
// prototype); the same step twice in a row is kept once. A quick question
// that was shown is the last thing of a turn: the words written after it are
// dropped, live and kept (the page shows no line for the step itself), while
// the steps after it are still kept.

import { TOOL_FAILED } from "@software-factory/core";

export const TOOL_PREFIX = "Using mcp__setup__";
// Claude Code reading or searching, as core's activity.ts puts it.
export const SHOWN = /^(Reading|Searching|Looking)/;
// Claude Code changing a file, or running a command, in plain words.
const EDITING = /^(?:Editing|Writing) (.*)$/;
const RUNNING =
  /^(?:Running|Checking the|Installing packages|Building|Working with git)/;
// A step, and what it was about when it says ("draw" about "Thank-you page").
export const STEP_MARK = /<!-- step: ([a-z_]+)(?: \| ((?:(?!-->).)*?))? -->/;

// The coach's tool a line names: "Using add choice (setup)", as Claude Code's
// events are put into words (core's activity.ts), or its full name.
export function toolOf(line: string): string | null {
  if (line.startsWith(TOOL_PREFIX)) return line.slice(TOOL_PREFIX.length);
  const named = /^Using (.+?) \(setup\)(?:: .*)?$/.exec(line);
  return named ? (named[1] ?? "").replaceAll(" ", "_") : null;
}

// What a step was about: the words after the tool ("Using draw (setup):
// Thank-you page"), or the file or words read ("Reading src/pay.tsx").
function aboutOf(line: string): string {
  const named = /^Using .+? \(setup\): (.*)$/.exec(line);
  const read =
    /^(?:Reading|Searching for|Looking for files|Looking through:?) (.*)$/.exec(
      line,
    );
  const about = named?.[1] ?? read?.[1] ?? "";
  // A search pattern is not words to show ("(?i)(pickup|ready)").
  if (!named && /[()[\]{}*|\\^$]/.test(about)) return "";
  return about
    .replaceAll("-->", "")
    .replaceAll("|", "/")
    .replace(/\s+/g, " ")
    .trim();
}

function kindOf(line: string): "edit" | "run" | "read" | null {
  if (EDITING.test(line)) return "edit";
  if (RUNNING.test(line)) return "run";
  return SHOWN.test(line) ? "read" : null;
}

function stepOf(line: string, words: string): string | null {
  const tool = toolOf(line);
  if (tool) return withAbout(tool, line);
  const kind = kindOf(line);
  if (!kind) return null;
  // Its own words are reported too: "Looking at…" said is not a step.
  const said = words.replace(/\s+/g, " ");
  if (said.includes(line.replace(/…$/, ""))) return null;
  return kind === "read" ? withAbout(kind, line) : aboutChanged(kind, line);
}

// A file changed (its last two folders and name), a command (what it is for).
function aboutChanged(step: string, line: string): string {
  const file = EDITING.exec(line)?.[1];
  const about = (
    file
      ? file.split("/").slice(-3).join("/")
      : line.slice(line.indexOf(":") + 1 || line.length)
  )
    .replaceAll("-->", "")
    .replaceAll("|", "/")
    .replace(/\s+/g, " ")
    .trim();
  return about && (file || line.includes(":")) ? `${step} | ${about}` : step;
}

function withAbout(step: string, line: string): string {
  const about = aboutOf(line);
  return about ? `${step} | ${about}` : step;
}

// The question box's step, with the question when the line said it.
function isAsk(step: string): boolean {
  return step === "ask" || step.startsWith("ask | ");
}

function mark(step: string): string {
  return `<!-- step: ${step} -->`;
}

function joined(...parts: string[]): string {
  return parts.filter(Boolean).join("\n\n");
}

export class KeptSteps {
  // The turn's words and steps up to its last step; all Claude Code had
  // shown of its words at that step; and all it shows now.
  private said = "";
  private seen = "";
  private live = "";
  // Whether a quick question was shown in this turn: nothing is said after.
  private asked = false;
  start(): void {
    this.said = "";
    this.seen = "";
    this.live = "";
    this.asked = false;
  }

  // Claude Code shows its words so far: the words and steps to show.
  wrote(reply: string): string {
    this.live = reply;
    return joined(this.said, this.after());
  }

  // Claude Code reported what it does: the words and steps to show when
  // that was a step, null when it was not (or the same step again).
  took(line: string): string | null {
    if (line.startsWith(TOOL_FAILED)) return this.failed();
    const step = stepOf(line, this.live);
    if (!step) return null;
    const words = this.after();
    this.seen = this.live;
    if (!words && this.said.endsWith(mark(step))) return null;
    this.said = joined(this.said, words, mark(step));
    if (isAsk(step)) this.asked = true;
    return this.said;
  }

  // A tool answered with an error: when the step before was a drawing, it
  // is kept as one that failed ("Couldn't draw"), not as drawn; when it
  // was a quick question the box refused, or a drop that did not happen, it
  // is not kept at all (the words that follow stay: they are the question
  // asked in plain words, or say it is still open).
  private failed(): string | null {
    const refused =
      /(?:\n\n)?<!-- step: (?:ask|drop)(?: \| (?:(?!-->).)*?)? -->$/.exec(
        this.said,
      );
    if (refused) {
      this.said = this.said.slice(0, refused.index);
      this.asked = false;
      return joined(this.said, this.after());
    }
    const drawn = /<!-- step: draw( \| (?:(?!-->).)*?)? -->$/.exec(this.said);
    if (!drawn) return null;
    this.said = `${this.said.slice(0, drawn.index)}<!-- step: draw_failed${drawn[1] ?? ""} -->`;
    return joined(this.said, this.after());
  }

  // The turn's answer: with steps, what was shown (Claude Code's result
  // holds only its words after the last step); otherwise its result.
  answer(result: string): string {
    return this.said ? joined(this.said, this.after()) : result;
  }

  // Its words after the last step, none once a question was shown.
  private after(): string {
    return this.asked ? "" : this.fresh().trim();
  }

  // Its words after the last step (each answer between two steps starts
  // afresh).
  private fresh(): string {
    return this.live.startsWith(this.seen)
      ? this.live.slice(this.seen.length)
      : this.live;
  }
}
