// The conversation beside the canvas, a group chat of the team, the kobold
// and Doodle, roomy as a chat: what was said (talk-messages.tsx), with
// Doodle's quick questions (ask-widget.tsx), and a box to talk to the
// kobold. It changes the board while it talks. The panel it sits in: side-panel.tsx.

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

import { withAbout } from "./plan-about.ts";
import { nameOf } from "./board/nodes";
import {
  type ChatPictures,
  PictureButton,
  PicturesToSend,
  useChatPictures,
} from "./chat-pictures";
import { ReplyToExpert } from "./expert/reply-to-expert";
import { toTheExpert } from "./expert/to-the-expert";
import { Messages } from "./talk-messages";
import { useKoboldCall } from "./kobold-call";
import { TalkCall } from "./talk-call";

export function ChatTab({
  page,
  refused,
  open,
  attached,
  about,
  onDropAbout,
  onSent,
  onDetach,
  onRefused,
}: Readonly<{
  page: ExplorationPage;
  refused: string | null;
  open: boolean;
  attached: string[];
  about?: string | null;
  onDropAbout?: () => void;
  onSent: () => void;
  onDetach: (thing: string) => void;
  onRefused: (text: string | null) => void;
}>) {
  // The box to type in, where "Own words…" and "Change it" put the cursor.
  const box = useRef<HTMLTextAreaElement>(null);
  const call = useKoboldCall(page, attached, onSent);
  // What is typed; a Reply under what the Expert said starts it with
  // @Expert and puts the cursor in the box.
  const [text, setText] = useState("");
  const reply = () => {
    setText(toTheExpert);
    box.current?.focus();
  };
  return (
    <ReplyToExpert.Provider value={reply}>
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
        {open && about && onDropAbout && (
          <About about={about} onDrop={onDropAbout} />
        )}
        {open && (
          <TalkBox
            page={page}
            call={call}
            attached={attached}
            about={about}
            box={box}
            text={text}
            onText={setText}
            onSent={onSent}
            onRefused={onRefused}
          />
        )}
      </TalkCall.Provider>
    </ReplyToExpert.Provider>
  );
}

// Where the person talks to the kobold: a box to type in with Send and
// Talk; during a call, the voice in its place.
function TalkBox({
  page,
  call,
  attached,
  about,
  box,
  text,
  onText,
  onSent,
  onRefused,
}: Readonly<{
  page: ExplorationPage;
  call: VoiceCall;
  attached: string[];
  about?: string | null;
  box: RefObject<HTMLTextAreaElement | null>;
  text: string;
  onText: (text: string) => void;
  onSent: () => void;
  onRefused: (problem: string | null) => void;
}>) {
  const pictures = useChatPictures(onRefused);
  const talking = showsVoice(useVoiceCall(call));
  const busy = page.talk.writing !== null;
  // While its answer is still being written, Stop stays at hand.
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
      text: withAbout(text, about ?? null),
      attached,
      ...(pictures.pictures.length > 0 ? { pictures: pictures.pictures } : {}),
    }).then(
      () => {
        onText("");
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
      onText={onText}
      busy={busy}
      onSend={send}
      onStop={stop}
      onTalk={() => {
        call.start();
      }}
      pictures={pictures}
    />
  );
}

// The box to type in (shadcn AI Elements' Prompt Input), roomy: two lines
// to start, growing with the words, Enter sends and Shift+Enter starts a
// new line; below it, quiet round buttons: a picture at the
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
  // Pictures sent with the words (pasted, dropped or chosen).
  pictures: ChatPictures;
}>) {
  const t = useTranslation().t;
  const ready = text.trim() !== "" || pictures.pictures.length > 0;
  let placeholder = t("explore.talk.placeholder");
  if (fresh) placeholder = t("explore.talk.yourIdea");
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
        placeholder={placeholder}
        rows={2}
        text={text}
        onText={onText}
        onSend={onSend}
        ready={ready}
      />
      <PromptInputFooter>
        <PictureButton pictures={pictures} />
        <TalkButton onTalk={onTalk} label={t("explore.talk.outLoud")} />
        <ChatSend busy={busy} typed={ready} onStop={onStop} />
      </PromptInputFooter>
    </PromptInput>
  );
}

// The paragraph of the plan what is typed next is about.
function About({
  about,
  onDrop,
}: Readonly<{ about: string; onDrop: () => void }>) {
  const t = useTranslation().t;
  return (
    <div className="px-5 pb-2">
      <button
        type="button"
        onClick={onDrop}
        className="inline-flex max-w-full items-center gap-1 rounded-lg bg-wash px-2.5 py-1 text-left text-xs text-wash-foreground"
        title={t("explore.talk.takeOff")}
      >
        <span className="line-clamp-2">
          {t("explore.talk.about", { text: about })}
        </span>{" "}
        ×
      </button>
    </div>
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
