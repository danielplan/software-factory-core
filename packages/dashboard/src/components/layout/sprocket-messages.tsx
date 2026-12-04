// What Sprocket and the person have said so far in Sprocket's window
// (shadcn AI Elements' Chat and Message patterns), with
// the answer as it is written: the support kobold's conversation, or the
// setup coach's while Kobble is set up. Each persona Sprocket proposes shows
// as its card (persona-card.tsx); the cards of its latest answer with cards
// can be answered from the card, so with several, adding one leaves the
// others' buttons (each card says once its persona is in Personas).

import { useTranslation } from "react-i18next";

import { Chat, ChatTurn } from "@/components/ai-elements/chat";
import { Markdown } from "@/components/markdown";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import { Message, MessageContent } from "@/components/ui/message";
import { partsOf, proposalsIn } from "@/lib/persona-proposal";

import { PersonaCard } from "./persona-card";

export type Said = { mine: boolean; text: string };

// The box to answer in, beside the messages (sprocket-input.tsx and the
// setup coach's box): a card's Change puts the cursor there.
function focusAnswer() {
  document
    .querySelector<HTMLTextAreaElement>("[data-sprocket-answer] textarea")
    ?.focus();
}

export function Messages({
  messages,
  writing,
  status,
  onSay,
}: Readonly<{
  messages: Said[];
  // The answer so far; "" before its first words; null when not answering.
  writing: string | null;
  // What Sprocket does before its first words, in plain words.
  status: string;
  // Says something to Sprocket for the person (a card's answer); a promise
  // back keeps the card's button spinning until it is sent.
  onSay?: (text: string) => Promise<unknown>;
}>) {
  // Sprocket's latest answer that proposed personas: its cards wait.
  const proposing = messages.findLastIndex(
    (message) => !message.mine && proposalsIn(message.text).length > 0,
  );
  return (
    <Chat className="gap-3 px-4 py-3 text-[13px] leading-relaxed">
      {messages.map((message, at) => (
        <ChatTurn key={at} id={String(at)} mine={message.mine}>
          {message.mine ? (
            <Message align="end" className="text-[13px]">
              <MessageContent>
                <Bubble align="end" variant="muted" className="max-w-[85%]">
                  <BubbleContent className="rounded-lg bg-surface px-3 py-1.5 text-[13px]">
                    {message.text}
                  </BubbleContent>
                </Bubble>
              </MessageContent>
            </Message>
          ) : (
            <SprocketSaid
              text={message.text}
              onSay={at === proposing && writing == null ? onSay : undefined}
              onChange={focusAnswer}
            />
          )}
        </ChatTurn>
      ))}
      {writing != null && (
        <ChatTurn id="writing">
          <div className="grid gap-3 text-muted-foreground">
            {writing ? <Written text={writing} /> : status}
          </div>
        </ChatTurn>
      )}
    </Chat>
  );
}

function SprocketSaid({
  text,
  onSay,
  onChange,
}: Readonly<{
  text: string;
  onSay: ((text: string) => Promise<unknown>) | undefined;
  onChange: () => void;
}>) {
  const t = useTranslation().t;
  return (
    <Message className="text-[13px]">
      <MessageContent className="gap-3">
        {partsOf(text).map((part, at) =>
          "proposal" in part ? (
            <PersonaCard
              key={at}
              proposal={part.proposal}
              onAdd={
                onSay &&
                (() =>
                  onSay(t("support.persona.yes", { name: part.proposal.name })))
              }
              onChange={onChange}
            />
          ) : (
            <div key={at} className="self-start">
              <Markdown text={part.text} />
            </div>
          ),
        )}
      </MessageContent>
    </Message>
  );
}

// The answer while it is written: each proposal's card once its block is done.
function Written({ text }: Readonly<{ text: string }>) {
  return (
    <>
      {partsOf(text).map((part, at) =>
        "proposal" in part ? (
          <PersonaCard key={at} proposal={part.proposal} />
        ) : (
          <Markdown key={at} text={part.text} />
        ),
      )}
    </>
  );
}
