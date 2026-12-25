// What is written on a card, in the interactive sketch's frame: what is
// tapped or set there is said at once, as the person's words.

import { CARD_STYLES } from "../../../../../core/src/kobble/card-styles.ts";
import { shownVersion } from "../../../../../core/src/kobble/board-card.ts";
import { cardHtml } from "./card-html";
import { useBoardDo } from "./frame";
import { InteractiveSketch } from "./interactive-sketch";
import type { Thing } from "./nodes";

type Card = Extract<Thing, { kind: "card" }>;

export function CardContent({
  card,
  exploration,
  tokens,
  onNeed,
}: Readonly<{
  card: Card;
  exploration: string;
  tokens: Record<string, string>;
  onNeed: (need: number) => void;
}>) {
  const act = useBoardDo(exploration);
  return (
    <InteractiveSketch
      sketch={card.id}
      html={cardHtml(shownVersion(card))}
      tokens={tokens}
      styles={CARD_STYLES}
      sent={card.sent ?? null}
      starts={undefined}
      open={false}
      notesHidden
      atOnce
      onNeed={onNeed}
      onStopped={() => {
        void act("board", { do: { act: "broke", id: card.id } });
      }}
      say={null}
      send={({ words, state, html }) => {
        void act("board", {
          do: { act: "send", id: card.id, words, state, picture: html },
        });
      }}
    />
  );
}
