// What the page hears from an interactive sketch's frame (decision 0110):
// only words, a state, a size and a picture, each checked for its shape and
// size. A message that does not fit is nothing.

import { z } from "zod";

import {
  HTML_DRAWING_MAX,
  SENT_STATE_MAX,
  SENT_WORDS_MAX,
} from "../../../../../core/src/kobble/drawing.ts";

const size = z.number().min(0).max(20_000);

const messageSchema = z.discriminatedUnion("type", [
  z.object({ kobble: z.literal(1), type: z.literal("beat") }),
  z.object({ kobble: z.literal(1), type: z.literal("failed") }),
  z.object({
    kobble: z.literal(1),
    type: z.literal("size"),
    need: size,
    height: size,
  }),
  z.object({
    kobble: z.literal(1),
    type: z.literal("picture"),
    html: z.string().max(HTML_DRAWING_MAX),
  }),
  z.object({
    kobble: z.literal(1),
    type: z.literal("answer"),
    words: z.string().trim().min(1).max(SENT_WORDS_MAX),
    state: z.string().max(SENT_STATE_MAX),
  }),
  z.object({
    kobble: z.literal(1),
    type: z.literal("say"),
    words: z.string().trim().min(1).max(500),
  }),
]);

export type SketchMessage = z.infer<typeof messageSchema>;

// The message, when it came from that sketch's own frame and fits.
export function sketchMessage(
  event: { source: unknown; data: unknown },
  frame: unknown,
): SketchMessage | null {
  if (!frame || event.source !== frame) return null;
  const parsed = messageSchema.safeParse(event.data);
  return parsed.success ? parsed.data : null;
}
