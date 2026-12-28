// What a coach's turn may do (talk.ts) is a part of what Claude Code can be
// run with.

import type { RunOptions } from "@software-factory/core";

// What a turn may do: its tools, what it may not touch, its instructions,
// and more MCP servers beside its own (a browser).
export type TurnRights = Pick<
  RunOptions,
  | "readOnly"
  | "tools"
  | "deny"
  | "allow"
  | "instructions"
  | "alsoMcp"
  | "editFolder"
  | "shell"
  | "ownFolder"
  | "writable"
  | "afterWrite"
  | "model"
  | "effort"
  | "timeLimitMs"
  | "agent"
>;
