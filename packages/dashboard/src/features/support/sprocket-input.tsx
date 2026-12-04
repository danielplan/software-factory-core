// The bottom of Sprocket's window: a question's feed and the input
// (shadcn AI Elements' Prompt Input pattern).

import { useTranslation } from "react-i18next";

import { post } from "@/api/client";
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

import { useCaughtErrors } from "./factory-errors";
import { Chips, Thinking } from "./kobold-chat";
import { askMode, looksLikeFeedback, say, type Thread } from "./tell-kobold";

// A question: the support kobold's own conversation.
export function AskFeed({
  thread,
  page,
}: Readonly<{ thread: Thread; page: Page }>) {
  const support = useSupport();
  const startAsk = useTranslation().t;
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
  const send = () => {
    const said = text.trim();
    if (!said) return;
    onText("");
    const question =
      thread.step === "ask" ||
      (thread.step === "choose" && !looksLikeFeedback(said));
    if (question) {
      if (thread.step !== "ask") askMode(where, false);
      void post("/api/kobble/support", { text: said, page }).catch(
        () => undefined,
      );
      return;
    }
    say(said, where, errors);
  };
  const placeholder = t(`feedback.window.placeholders.${thread.step}`);
  return (
    <PromptInput data-sprocket-answer className="mx-4 mt-2 mb-4" onSend={send}>
      <PromptInputTextarea
        id="sprocket-input"
        autoFocus
        rows={1}
        text={text}
        placeholder={placeholder}
        onText={onText}
        onSend={send}
        className="max-h-32 min-h-8 py-2"
      />
      <PromptInputFooter align="inline-end" className="pb-0">
        <ChatSend
          busy={support?.writing != null}
          typed={text.trim() !== ""}
          onStop={() =>
            post("/api/kobble/support/stop", {}).catch(() => undefined)
          }
          size="icon-sm"
          label={t("feedback.window.sendMessage")}
        />
      </PromptInputFooter>
    </PromptInput>
  );
}
