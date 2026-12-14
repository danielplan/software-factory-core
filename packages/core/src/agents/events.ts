// Reads the lines Claude Code prints (stream-json): the reply as it is being
// written, and the result at the end.

export type ClaudeResult = {
  ok: boolean;
  text: string;
  // Only when words told in the turn were taken in: the answer written
  // since (the last of them), where `text` is the whole turn's.
  latest?: string;
  error?: string;
  // Claude's conversation id, to continue the same conversation later.
  session?: string;
  // What its permissions refused during the turn: the tool and the path (or
  // the start of the command).
  refused?: Refusal[];
};

export type Refusal = { tool: string; path: string };

export type ClaudeEvent = {
  type?: string;
  subtype?: string;
  is_error?: boolean;
  result?: string;
  session_id?: string;
  permission_denials?: {
    tool_name?: string;
    tool_input?: { file_path?: unknown; command?: unknown };
  }[];
  event?: {
    type?: string;
    delta?: { type?: string; text?: string };
  } | null;
};

// One printed line as an event, or null when it is not JSON.
export function readEvent(line: string): ClaudeEvent | null {
  try {
    return JSON.parse(line) as ClaudeEvent;
  } catch {
    return null;
  }
}

// For a part of the reply being written: the reply so far, given what was
// written before this event.
export function replySoFar(event: ClaudeEvent, writing: string): string {
  const part = event.event;
  let reply = writing;
  if (part?.type === "message_start") reply = "";
  if (part?.delta?.type === "text_delta") reply += part.delta.text ?? "";
  return reply;
}

// Whether this event is part of its thinking before (or between) its words.
export function addsThinking(event: ClaudeEvent): boolean {
  return event.event?.delta?.type === "thinking_delta";
}

// Whether this event adds text to the reply being written.
export function addsText(event: ClaudeEvent): boolean {
  return event.event?.delta?.type === "text_delta";
}

// What the permissions refused in a turn, as the result event lists it.
function refusalsOf(event: ClaudeEvent): Refusal[] {
  return (event.permission_denials ?? []).map((one) => {
    const input = one.tool_input;
    const path = input?.file_path ?? input?.command;
    return {
      tool: one.tool_name ?? "unknown",
      path: typeof path === "string" ? path.slice(0, 200) : "",
    };
  });
}

// The result event as a ClaudeResult; `errors` is what Claude printed as errors.
export function resultOf(event: ClaudeEvent, errors = ""): ClaudeResult {
  const refused = refusalsOf(event);
  const result = answerOf(event, errors);
  return refused.length > 0 ? { ...result, refused } : result;
}

// The answer or the error of the turn, without what was refused.
function answerOf(event: ClaudeEvent, errors: string): ClaudeResult {
  return event.is_error
    ? {
        ok: false,
        text: "",
        error: [String(event.result ?? event.subtype), errors.trim()]
          .filter(Boolean)
          .join(" "),
        session: event.session_id,
      }
    : {
        ok: true,
        text: event.result ?? "",
        session: event.session_id,
      };
}
