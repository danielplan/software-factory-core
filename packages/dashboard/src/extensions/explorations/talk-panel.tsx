// The conversation beside the canvas, a group chat of the team, the kobold
// and the Expert, roomy as a chat: what was said (talk-messages.tsx), with
// Doodle's quick questions (ask-widget.tsx), and a box to talk to the
// kobold, which waits while the kobold builds a prototype (chat-wait.ts).
// It changes the board while it talks. The panel it sits in: side-panel.tsx.

import { type RefObject, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, messageOf, post } from "@/api/client";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { ChatSend } from "@/components/chat-send";
import { TalkButton } from "@/components/talk-button";
import { cn } from "@/lib/utils";

import { showsVoice } from "@/lib/voice/call";
import { useVoiceCall } from "@/hooks/voice/use-voice-call";
import { VoiceView } from "@/components/voice/voice-view";
import type { VoiceCall } from "@/lib/voice/voice-call";

import { nameOf } from "./board/nodes";
import { buildingNow } from "./chat-wait";
import {
  type ChatPictures,
  PictureButton,
  PicturesToSend,
  useChatPictures,
} from "./chat-pictures";
import { ExpertChip } from "./expert/expert-chip";
import { Messages } from "./talk-messages";
import { useKoboldCall } from "./kobold-call";
import { TalkCall } from "./talk-call";

export function ChatTab({
  page,
  refused,
  open,
  attached,
  onSent,
  onDetach,
  onRefused,
}: Readonly<{
  page: ExplorationPage;
  refused: string | null;
  open: boolean;
  attached: string[];
  onSent: () => void;
  onDetach: (thing: string) => void;
  onRefused: (text: string | null) => void;
}>) {
  // The box to type in, where "Own words…" and "Change it" put the cursor.
  const box = useRef<HTMLTextAreaElement>(null);
  const call = useKoboldCall(page, attached, onSent);
  return (
    <TalkCall.Provider value={call}>
      <Messages
        page={page}
        refused={refused}
        onOwnWords={() => box.current?.focus()}
        onTryAgain={() => {
          post("/api/kobble/explorations/again", {
            id: page.exploration.id,
          }).catch((error: unknown) => {
            onRefused(messageOf(error));
          });
        }}
      />
      {open && attached.length > 0 && (
        <Attached page={page} attached={attached} onDetach={onDetach} />
      )}
      {open && (
        <TalkBox
          page={page}
          call={call}
          attached={attached}
          box={box}
          onSent={onSent}
          onRefused={onRefused}
        />
      )}
    </TalkCall.Provider>
  );
}

// Where the person talks to the kobold: a box to type in with Send and
// Talk; during a call, the voice in its place; while the kobold builds a
// prototype, one line saying the chat waits until it is ready (what was
// typed stays).
function TalkBox({
  page,
  call,
  attached,
  box,
  onSent,
  onRefused,
}: Readonly<{
  page: ExplorationPage;
  call: VoiceCall;
  attached: string[];
  box: RefObject<HTMLTextAreaElement | null>;
  onSent: () => void;
  onRefused: (problem: string | null) => void;
}>) {
  const [text, setText] = useState("");
  const pictures = useChatPictures(onRefused);
  const talking = showsVoice(useVoiceCall(call));
  const busy = page.talk.writing !== null;
  // While its answer is still being written, Stop stays at hand.
  if (buildingNow(page.runs) && !busy) return <WhileBuilding />;
  if (talking)
    return (
      <div className="border-t border-border-soft p-4">
        <VoiceView
          call={call}
          coachProblem={page.talk.problem}
          onEnd={() => {
            call.end();
          }}
        />
      </div>
    );
  const stop = () =>
    post("/api/kobble/explorations/stop", { id: page.exploration.id }).catch(
      (error: unknown) => {
        onRefused(messageOf(error));
      },
    );
  const send = () => {
    onRefused(null);
    post("/api/kobble/explorations/say", {
      id: page.exploration.id,
      text,
      attached,
      ...(pictures.pictures.length > 0 ? { pictures: pictures.pictures } : {}),
    }).then(
      () => {
        setText("");
        pictures.clear();
        onSent();
      },
      (error: unknown) => {
        onRefused(messageOf(error));
      },
    );
  };
  return (
    <TypeBox
      box={box}
      fresh={!page.exploration.idea}
      text={text}
      onText={setText}
      busy={busy}
      onSend={send}
      onStop={stop}
      onTalk={() => {
        call.start();
      }}
      expert={page.expert.jumpsIn}
      pictures={pictures}
    />
  );
}

// The box to type in (shadcn AI Elements' Prompt Input), roomy: two lines
// to start, growing with the words, Enter sends and Shift+Enter starts a
// new line; below it, quiet round buttons: a picture and the Expert at the
// left, Talk and Send (an arrow) at the right. While the
// kobold answers, what is sent joins its answer, and Stop ends it.
function TypeBox({
  box,
  fresh,
  text,
  onText,
  busy,
  onSend,
  onStop,
  onTalk,
  expert,
  pictures,
}: Readonly<{
  box: RefObject<HTMLTextAreaElement | null>;
  // A new exploration, waiting for the team's idea.
  fresh: boolean;
  text: string;
  onText: (text: string) => void;
  busy: boolean;
  onSend: () => void;
  onStop: () => Promise<unknown>;
  onTalk: () => void;
  // Whether the Expert speaks up by itself (its chip next to the microphone).
  expert: boolean;
  // Pictures sent with the words (pasted, dropped or chosen).
  pictures: ChatPictures;
}>) {
  const t = useTranslation().t;
  const ready = text.trim() !== "" || pictures.pictures.length > 0;
  return (
    <PromptInput
      className={cn(
        "mx-4 mb-4",
        pictures.dropping && "rounded-xl ring-2 ring-ring/50",
      )}
      onSend={onSend}
      onPaste={pictures.onPaste}
      onDragOver={pictures.onDragOver}
      onDragLeave={pictures.onDragLeave}
      onDrop={pictures.onDrop}
    >
      <PicturesToSend pictures={pictures} />
      <PromptInputTextarea
        inputRef={box}
        aria-label={t("explore.talk.talk")}
        placeholder={
          fresh ? t("explore.talk.yourIdea") : t("explore.talk.placeholder")
        }
        rows={2}
        text={text}
        onText={onText}
        onSend={onSend}
        ready={ready}
      />
      <PromptInputFooter>
        <PictureButton pictures={pictures} />
        <ExpertChip on={expert} />
        <TalkButton onTalk={onTalk} label={t("explore.talk.outLoud")} />
        <ChatSend busy={busy} typed={ready} onStop={onStop} />
      </PromptInputFooter>
    </PromptInput>
  );
}

// In the box's place while the kobold builds a prototype.
function WhileBuilding() {
  const t = useTranslation().t;
  return (
    <p
      role="status"
      className="mx-4 mb-4 rounded-xl border border-border-soft bg-surface-2 px-4 py-3 text-[13px] text-muted-foreground"
    >
      {t("explore.talk.building")}
    </p>
  );
}

// The things attached to what is typed next, each with a way to take it off.
function Attached({
  page,
  attached,
  onDetach,
}: Readonly<{
  page: ExplorationPage;
  attached: string[];
  onDetach: (thing: string) => void;
}>) {
  const t = useTranslation().t;
  return (
    <div className="flex flex-wrap gap-1.5 px-5 pb-2">
      {attached.map((id) => {
        const thing = page.board.things.find((one) => one.id === id);
        return thing ? (
          <button
            key={id}
            type="button"
            onClick={() => {
              onDetach(id);
            }}
            className="inline-flex h-6 max-w-[200px] items-center gap-1 rounded-full bg-wash px-2.5 text-xs text-wash-foreground"
            title={t("explore.talk.takeOff")}
          >
            <span className="truncate">{nameOf(thing, t)}</span> ×
          </button>
        ) : null;
      })}
    </div>
  );
}
