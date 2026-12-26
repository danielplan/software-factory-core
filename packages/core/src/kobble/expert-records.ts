// What the Expert in an exploration's chat learns from the team, kept for
// the whole factory in kobble/reviewers/ (the folder's name is from the
// reviewers the Expert replaced): what the team decided about its points
// (decisions.json, only ever added to), the house rules that led to
// (house-rules.json), and whether it jumps in by itself (settings.json).
// The points themselves are in the chat (conversation.ts).

import { z } from "zod";

import { EXPERT_AREAS } from "./conversation.ts";

// The areas of the Expert's points, and its points, as the chat keeps them.
export {
  EXPERT_AREAS,
  type ExpertArea,
  type ExpertPoint,
  SMALL_LOOKS,
} from "./conversation.ts";

const text = z.string().trim().min(1);

// Who a decision is about: an area of the Expert's, or (in records from
// before it) one of the three reviewers or the test user.
const WHO = ["ui", "tech", "product", "test", "screens"] as const;

// What the team did with a point: said Do it (or, before that, Fix it), or
// kept it as it is (with why, when they said); "open" is in records from
// before.
export const DECISION_ACTS = ["do", "fix", "kept", "open"] as const;

export const decisionSchema = z.strictObject({
  id: z.string().regex(/^D-\d+$/),
  at: z.iso.datetime(),
  exploration: z.string(),
  // The Expert's point; a reviewer's look and its note's number before.
  point: z.string().optional(),
  review: z.string().optional(),
  n: z.number().int().positive().optional(),
  by: z.enum(WHO),
  what: z.string(),
  suggestion: z.string(),
  act: z.enum(DECISION_ACTS),
  reason: z.string().optional(),
});
export type Decision = z.infer<typeof decisionSchema>;

export const decisionsSchema = z.strictObject({
  decisions: z.array(decisionSchema),
});
export type Decisions = z.infer<typeof decisionsSchema>;

// The team's house rules: what this team decided should always hold ("phone
// first", "one shop for now"), which win over the Expert's judgement. They
// are proposed from the decisions; only the team confirms one. One turned
// down stays, so it is not proposed again. A rule is for one area, or all;
// "ui" is in records from before.
export const HOUSE_RULE_STATES = ["proposed", "confirmed", "rejected"] as const;
export const HOUSE_RULE_BY = [...EXPERT_AREAS, "ui", "all"] as const;

export const houseRuleSchema = z.strictObject({
  id: z.string().regex(/^H-\d+$/),
  by: z.enum(HOUSE_RULE_BY),
  text: text,
  state: z.enum(HOUSE_RULE_STATES),
  // The decisions it came from.
  from: z.array(z.string()),
  added: z.iso.datetime(),
});
export type HouseRule = z.infer<typeof houseRuleSchema>;

// How the Expert works for this factory: whether it jumps in by itself at
// the moments that matter, or only answers when asked. On unless the team
// switched it off.
export const expertSettingsSchema = z.strictObject({
  speakUp: z.boolean(),
});
export type ExpertSettings = z.infer<typeof expertSettingsSchema>;

export const houseRulesSchema = z.strictObject({
  rules: z.array(houseRuleSchema).max(60),
});
export type HouseRules = z.infer<typeof houseRulesSchema>;
