// The conversation beside the canvas, a group chat of the team, the kobold
// and Tinker, roomy as a chat: what was said (talk-messages.tsx) and a box
// to talk to the kobold. It changes the board while it talks. The panel it
// sits in: side-panel.tsx.

import { Mic } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, messageOf, post } from "@/api/client";
import { ChatSend } from "@/components/chat-send";
import { Button } from "@/components/ui/button";

import { showsVoice } from "@/lib/voice/call";
import { useVoiceCall } from "@/hooks/voice/use-voice-call";
import { VoiceView } from "@/components/voice/voice-view";

import { nameOf } from "./board/nodes";
import { ExpertSwitch } from "./expert/expert-switch";
import { Messages } from "./talk-messages";
import { useKoboldCall } from "./kobold-call";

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
  return (
    <>
      <Messages page={page} refused={refused} />
      {open && attached.length > 0 && (
        <Attached page={page} attached={attached} onDetach={onDetach} />
      )}
      {open && (
        <TalkBox
          page={page}
          attached={attached}
          onSent={onSent}
          onRefused={onRefused}
        />
      )}
    </>
  );
}

// Where the person talks to the kobold: a box to type in with Send and
// Talk; during a call, the voice in its place.
function TalkBox({
  page,
  attached,
  onSent,
  onRefused,
}: Readonly<{
  page: ExplorationPage;
  attached: string[];
  onSent: () => void;
  onRefused: (problem: string | null) => void;
}>) {
  const [text, setText] = useState("");
  const call = useKoboldCall(page, attached, onSent);
  const talking = showsVoice(useVoiceCall(call));
  const busy = page.talk.writing !== null;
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
    }).then(
      () => {
        setText("");
        onSent();
      },
      (error: unknown) => {
        onRefused(messageOf(error));
      },
    );
  };
  return (
    <TypeBox
      fresh={!page.exploration.problem}
      text={text}
      onText={setText}
      busy={busy}
      onSend={send}
      onStop={stop}
      onTalk={() => {
        call.start();
      }}
      expert={page.expert.jumpsIn}
    />
  );
}

// The box to type in, roomy: two lines to start, growing with the words, Enter sends and
// Shift+Enter starts a new line; Talk and Send (an arrow) below. While the
// kobold answers, what is sent joins its answer, and Stop ends it.
function TypeBox({
  fresh,
  text,
  onText,
  busy,
  onSend,
  onStop,
  onTalk,
  expert,
}: Readonly<{
  // A new exploration, waiting for the team's idea.
  fresh: boolean;
  text: string;
  onText: (text: string) => void;
  busy: boolean;
  onSend: () => void;
  onStop: () => Promise<unknown>;
  onTalk: () => void;
  // Whether the Expert jumps in by itself (the switch next to the microphone).
  expert: boolean;
}>) {
  const t = useTranslation().t;
  // It grows with the words, up to about eight lines, and shrinks when sent.
  const grow = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const box = grow.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${String(box.scrollHeight)}px`;
  }, [text]);
  return (
    <form
      className="mx-4 mb-4 grid gap-2 rounded-xl border border-border bg-card p-3 shadow-[0_1px_2px_rgb(20_24_36/0.05)] focus-within:ring-2 focus-within:ring-blue/25"
      onSubmit={(event) => {
        event.preventDefault();
        onSend();
      }}
    >
      <textarea
        aria-label={t("explore.talk.talk")}
        placeholder={
          fresh ? t("explore.talk.yourIdea") : t("explore.talk.placeholder")
        }
        rows={2}
        value={text}
        onChange={(event) => {
          onText(event.target.value);
        }}
        onKeyDown={(event) => {
          // Enter sends; Shift+Enter starts a new line.
          if (event.key !== "Enter" || event.shiftKey) return;
          event.preventDefault();
          if (text.trim()) onSend();
        }}
        ref={grow}
        className="max-h-48 min-h-11 resize-none overflow-y-auto bg-transparent px-1 text-[13px] leading-relaxed outline-none placeholder:text-muted-foreground"
      />
      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="pill-sm"
          variant="ring"
          aria-label={t("explore.talk.outLoud")}
          onClick={onTalk}
        >
          <Mic aria-hidden className="size-4" />
        </Button>
        <ExpertSwitch on={expert} />
        <ChatSend
          busy={busy}
          typed={text.trim() !== ""}
          onStop={onStop}
          size="pill-sm"
          className="ml-auto"
        />
      </div>
    </form>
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
