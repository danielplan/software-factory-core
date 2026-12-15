// The bottom of Sprocket's window: a question's feed and the input
// (shadcn AI Elements' Prompt Input pattern), as in every chat with a
// kobold: pictures pasted, dropped or chosen, and Talk, a voice call with
// Sprocket in place of the box.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import {
  type ChatPictures,
  PictureButton,
  PicturesToSend,
  useChatPictures,
} from "@/components/chat-pictures";
import { TalkButton } from "@/components/talk-button";
import { VoiceView } from "@/components/voice/voice-view";
import { useVoiceCall } from "@/hooks/voice/use-voice-call";
import { showsVoice } from "@/lib/voice/call";
import { cn } from "@/lib/utils";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { ChatSend } from "@/components/chat-send";
import { Messages } from "@/components/layout/sprocket-messages";

import type { SupportView } from "@/api/schemas/support";
import type { Page } from "@/lib/routes";
import { useSupport } from "./use-support";
import { demoOn } from "@/components/layout/action-cards";

import { useCaughtErrors } from "./factory-errors";
import { useSprocketCall } from "./sprocket-call";
import { Chips, Thinking } from "./kobold-chat";
import { askMode, looksLikeFeedback, say, type Thread } from "./tell-kobold";

// A question: the support kobold's own conversation.
export function AskFeed({
  thread,
  page,
}: Readonly<{ thread: Thread; page: Page }>) {
  const support = useSupport();
  const startAsk = useTranslation().t;
  if (demoOn())
    return (
      <Messages
        messages={[
          { mine: true, text: "Pause card 87, and note that the export button is hidden on phones." },
          { mine: false, text: "Done. I made the signal and paused the card. (Made-up demo.)", did: true },
        ]}
        writing={null}
        status=""
      />
    );
  if (support && (support.messages.length > 0 || support.writing !== null))
    return <Said support={support} page={page} />;
  return (
    <div className="flex min-h-0 flex-1 flex-col justify-end gap-2.5 px-4 pt-3 pb-2 text-[13px]">
      {thread.thinking ? (
        <Thinking />
      ) : (
        thread.lines.length > 0 && (
          <>
            <p className="self-start motion-safe:animate-rise">
              {startAsk("feedback.window.starts.startAsk.line")}
            </p>
            <Chips
              choices={startAsk("feedback.window.starts.startAsk.examples", {
                returnObjects: true,
              })}
              onPick={(text) => {
                void post("/api/kobble/support", { text, page }).catch(
                  () => undefined,
                );
              }}
            />
          </>
        )
      )}
    </div>
  );
}

// What the support kobold and the person said so far.
function Said({
  support,
  page,
}: Readonly<{ support: SupportView; page: Page }>) {
  const t = useTranslation().t;
  return (
    <Messages
      messages={support.messages.map((message) => ({
        mine: message.from === "you",
        text: message.text,
        pictures: message.pictures,
        waiting: message.waiting,
      }))}
      writing={support.writing}
      status={support.activity ?? t("support.thinking")}
      onSay={(text) =>
        post("/api/kobble/support", { text, page }).catch(() => undefined)
      }
    />
  );
}

export function Input({
  page,
  thread,
  text,
  onText,
}: Readonly<{
  page: Page;
  thread: Thread;
  text: string;
  onText: (text: string) => void;
}>) {
  const t = useTranslation().t;
  const errors = useCaughtErrors();
  const where = t(`shell.pages.${page}`);
  const support = useSupport();
  const [problem, setProblem] = useState<string | null>(null);
  const pictures = useChatPictures(setProblem);
  const call = useSprocketCall(page, where, support);
  const talking = showsVoice(useVoiceCall(call));
  const send = () => {
    const said = text.trim();
    const shown = pictures.pictures;
    if (!said && shown.length === 0) return;
    onText("");
    pictures.clear();
    setProblem(null);
    // Pictures always go to Sprocket: a question about what they show.
    const question =
      shown.length > 0 ||
      thread.step === "ask" ||
      (thread.step === "choose" && !looksLikeFeedback(said));
    if (question) {
      if (thread.step !== "ask") askMode(where, false);
      post("/api/kobble/support", {
        text: said,
        page,
        ...(shown.length > 0 ? { pictures: shown } : {}),
      }).catch((error: unknown) => {
        setProblem(messageOf(error));
      });
      return;
    }
    say(said, where, errors);
  };
  if (talking)
    return (
      <div className="flex-none px-4 pb-4">
        <VoiceView
          call={call}
          coachProblem={support?.problem ?? null}
          onEnd={() => {
            call.end();
          }}
        />
      </div>
    );
  return (
    <Box
      text={text}
      onText={onText}
      placeholder={t(`feedback.window.placeholders.${thread.step}`)}
      problem={problem}
      pictures={pictures}
      busy={support?.writing != null}
      onSend={send}
      onTalk={() => {
        call.start();
      }}
    />
  );
}

// The box itself: pictures above the words, then the picture button, Talk
// and Send.
function Box({
  text,
  onText,
  placeholder,
  problem,
  pictures,
  busy,
  onSend,
  onTalk,
}: Readonly<{
  text: string;
  onText: (text: string) => void;
  placeholder: string;
  problem: string | null;
  pictures: ChatPictures;
  busy: boolean;
  onSend: () => void;
  onTalk: () => void;
}>) {
  const t = useTranslation().t;
  const ready = text.trim() !== "" || pictures.pictures.length > 0;
  return (
    <>
      {problem && (
        <p role="alert" className="mx-4 mb-1.5 text-xs text-destructive">
          {problem}
        </p>
      )}
      <PromptInput
        data-sprocket-answer
        className={cn(
          "mx-4 mb-4",
          pictures.dropping && "rounded-2xl ring-2 ring-ring/50",
        )}
        onSend={onSend}
        onPaste={pictures.onPaste}
        onDragOver={pictures.onDragOver}
        onDragLeave={pictures.onDragLeave}
        onDrop={pictures.onDrop}
      >
        <PicturesToSend pictures={pictures} />
        <PromptInputTextarea
          id="sprocket-input"
          autoFocus
          rows={2}
          text={text}
          placeholder={placeholder}
          onText={onText}
          onSend={onSend}
          ready={ready}
        />
        <PromptInputFooter>
          <PictureButton pictures={pictures} />
          <TalkButton onTalk={onTalk} />
          <ChatSend
            busy={busy}
            typed={ready}
            onStop={() =>
              post("/api/kobble/support/stop", {}).catch(() => undefined)
            }
            label={t("feedback.window.sendMessage")}
          />
        </PromptInputFooter>
      </PromptInput>
    </>
  );
}
