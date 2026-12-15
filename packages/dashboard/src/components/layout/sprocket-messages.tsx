// What Sprocket and the person have said so far in Sprocket's window
// (shadcn AI Elements' Chat and Message patterns), with
// the answer as it is written: the support kobold's conversation, or the
// setup coach's while Kobble is set up. Each persona Sprocket proposes shows
// as its card (persona-card.tsx); the cards of its latest answer with cards
// can be answered from the card, so with several, adding one leaves the
// others' buttons (each card says once its persona is in Personas). What it
// did (a signal made, a card paused) shows as a small card too
// (action-card.tsx).

import { useTranslation } from "react-i18next";

import {
  Chat,
  ChatMine,
  ChatStatus,
  ChatTheirs,
  ChatTurn,
} from "@/components/ai-elements/chat";
import { SentPictures } from "@/components/chat-pictures";
import { Markdown } from "@/components/markdown";
import { partsOf, proposalsIn } from "@/lib/persona-proposal";
import { waitingFrom } from "@/lib/waiting-words";

import { ActionCard } from "./action-card";
import { PersonaCard } from "./persona-card";

export type Said = {
  mine: boolean;
  text: string;
  pictures?: string[];
  // Said while Sprocket worked and not taken in yet.
  waiting?: boolean;
};

// Where the page gets a picture put in Sprocket's chat.
const pictureAddress = (name: string) =>
  `/api/kobble/support/picture?name=${encodeURIComponent(name)}`;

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
  // What waits to be taken in is shown under the answer being written.
  const waitingAt = waitingFrom(messages);
  const turn = (message: Said, at: number) => (
    <ChatTurn key={at} id={String(at)} mine={message.mine}>
      {message.mine ? (
        <ChatMine
          waiting={message.waiting}
          above={
            message.pictures && (
              <SentPictures
                pictures={message.pictures}
                address={pictureAddress}
              />
            )
          }
        >
          {message.text.trim() ? message.text : null}
        </ChatMine>
      ) : (
        <SprocketSaid
          text={message.text}
          onSay={at === proposing && writing == null ? onSay : undefined}
          onChange={focusAnswer}
        />
      )}
    </ChatTurn>
  );
  return (
    <Chat>
      {messages.slice(0, waitingAt).map((message, at) => turn(message, at))}
      {writing != null && (
        <ChatTurn id="writing">
          {writing ? (
            <div className="grid max-w-[94%] gap-2 text-muted-foreground">
              <Written text={writing} />
            </div>
          ) : (
            <ChatStatus>{status}</ChatStatus>
          )}
        </ChatTurn>
      )}
      {messages
        .slice(waitingAt)
        .map((message, at) => turn(message, waitingAt + at))}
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
    <ChatTheirs>
      {partsOf(text).map((part, at) => {
        if ("did" in part) return <ActionCard key={at} did={part.did} />;
        if ("text" in part)
          return (
            <div key={at} className="self-start">
              <Markdown text={part.text} />
            </div>
          );
        return (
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
        );
      })}
    </ChatTheirs>
  );
}

// The answer while it is written: each proposal's card once its block is done.
function Written({ text }: Readonly<{ text: string }>) {
  return (
    <>
      {partsOf(text).map((part, at) => {
        if ("did" in part) return <ActionCard key={at} did={part.did} />;
        if ("text" in part) return <Markdown key={at} text={part.text} />;
        return <PersonaCard key={at} proposal={part.proposal} />;
      })}
    </>
  );
}
