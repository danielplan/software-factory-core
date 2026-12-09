import { ArrowUp, Mic } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { CoachView } from "@/api/client";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { showsVoice } from "@/lib/voice/call";
import { useVoiceCall } from "@/hooks/voice/use-voice-call";
import type { VoiceCall } from "@/lib/voice/voice-call";
import { VoiceView } from "@/components/voice/voice-view";

// Where the owner answers (shadcn AI Elements' Prompt Input pattern): the
// box to type in, with Talk beside it (or, as
// a big box, below it with Send); during a call, the voice in its place.
export function Answer({
  call,
  coach,
  onSay,
  placeholder,
  className,
  big = false,
}: Readonly<{
  call: VoiceCall;
  // Whether it is answering, and why it could not.
  coach: Pick<CoachView, "working" | "problem">;
  onSay: (text: string) => Promise<unknown>;
  placeholder?: string;
  className?: string;
  // The first box on a page: a few lines to write in, the buttons below.
  big?: boolean;
}>) {
  const t = useTranslation().t;
  const talking = showsVoice(useVoiceCall(call));
  if (talking)
    return (
      <VoiceView
        call={call}
        coachProblem={coach.problem}
        onEnd={() => {
          call.end();
        }}
      />
    );
  return (
    <Reply
      working={coach.working}
      placeholder={placeholder ?? t("setup.coach.answer")}
      className={className}
      big={big}
      onSay={onSay}
      onTalk={() => {
        call.start();
      }}
    />
  );
}

function Reply({
  working,
  placeholder,
  className,
  big,
  onSay,
  onTalk,
}: Readonly<{
  working: boolean;
  placeholder: string;
  className: string | undefined;
  big: boolean;
  onSay: (text: string) => Promise<unknown>;
  onTalk: () => void;
}>) {
  const t = useTranslation().t;
  const [text, setText] = useState("");
  const send = () => {
    if (!text.trim() || working) return;
    void onSay(text.trim());
    setText("");
  };
  return (
    <PromptInput
      data-sprocket-answer
      className={cn(
        big && "[&_[data-slot=input-group]]:shadow-soft",
        className,
      )}
      onSend={send}
    >
      <PromptInputTextarea
        aria-label={t("setup.coach.answerLabel")}
        rows={big ? 3 : 2}
        text={text}
        autoFocus
        placeholder={placeholder}
        className={cn(big && "text-base")}
        onText={setText}
        onSend={send}
      />
      <PromptInputFooter className={cn(big && "justify-end")}>
        <Buttons
          canSend={!working && text.trim() !== ""}
          big={big}
          onTalk={onTalk}
        />
      </PromptInputFooter>
    </PromptInput>
  );
}

// Talk and Send: below a big box at the right; in Sprocket's window, as in
// every chat with a kobold (Talk at the left, Send at the right).
function Buttons({
  canSend,
  big,
  onTalk,
}: Readonly<{ canSend: boolean; big: boolean; onTalk: () => void }>) {
  const t = useTranslation().t;
  if (!big)
    return (
      <>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label={t("setup.coach.talk")}
          title={t("setup.coach.talkTitle")}
          className="ml-auto rounded-full text-muted-foreground"
          onClick={onTalk}
        >
          <Mic aria-hidden className="size-4" />
        </Button>
        <Button
          type="submit"
          size="icon-sm"
          aria-label={t("setup.coach.send")}
          className="rounded-full disabled:opacity-30"
          disabled={!canSend}
        >
          <ArrowUp aria-hidden className="size-4" />
        </Button>
      </>
    );
  return (
    <span className="flex items-center gap-2">
      <IconAction
        label={t("setup.coach.talk")}
        title={t("setup.coach.talkTitle")}
        onClick={onTalk}
      >
        <Mic aria-hidden />
      </IconAction>
      <Button
        type="submit"
        size="icon"
        aria-label={t("setup.coach.send")}
        className="size-10 rounded-full"
        disabled={!canSend}
      >
        <ArrowUp aria-hidden />
      </Button>
    </span>
  );
}

// A round button with only an icon, beside the box.
function IconAction({
  label,
  title,
  onClick,
  children,
}: Readonly<{
  label: string;
  title: string;
  onClick: () => void;
  children: React.ReactNode;
}>) {
  return (
    <Button
      type="button"
      size="icon"
      variant="ghost"
      aria-label={label}
      title={title}
      className="size-10 rounded-full"
      onClick={onClick}
    >
      {children}
    </Button>
  );
}
