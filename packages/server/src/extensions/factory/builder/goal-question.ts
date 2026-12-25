// A question about a card's goal goes to Explore: the card waits, stuck as
// any question leaves it, and says where it is being explored.

import type { IdeasPlug } from "../../../plugs/ideas.ts";
import type { BoardCard } from "./decide.ts";
import { ownerAsk } from "./protocol.ts";

// The card's words, with where the question is explored; unchanged when the
// question is not about the goal, or nothing explores.
export function exploreQuestion(
  ideas: Pick<IdeasPlug, "question"> | null,
  card: Pick<BoardCard, "number" | "title">,
  text: string,
): string {
  const ask = ownerAsk(text);
  if (!ask?.goal || !ideas) return text;
  const best = ask.answers.find((one) => one.key === ask.suggested);
  const { id } = ideas.question({
    card: card.number,
    title: card.title,
    ask: ask.question,
    found: ask.where,
    suggested: best ? `${best.answer}\n\n${best.means}`.trim() : "",
  });
  return `This is about what should be true, so it waits in Explore as ${id}.\n\n${text}`;
}
