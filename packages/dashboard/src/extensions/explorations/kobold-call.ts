// The voice call with the kobold in an exploration: one for the page,
// sending what the person says (with the things they attached from the
// board; an open quick question clearly answered, as a tap) and reading
// the kobold's answers out loud, a question's answers with them. It ends when the page
// goes.

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, post } from "@/api/client";
import { LANGUAGES } from "@/lib/voice/languages";
import { useCoachVoice } from "@/hooks/voice/use-coach-voice";
import { VoiceCall } from "@/lib/voice/voice-call";

import { openAsk, spokenWithAsk, voiceAnswer } from "./voice-answer";

export function useKoboldCall(
  page: ExplorationPage,
  attached: string[],
  onSent: () => void,
): VoiceCall {
  const [call] = useState(() => new VoiceCall());
  const { id } = page.exploration;
  const t = useTranslation().t;
  useEffect(() => {
    call.sendTo(async (text, language) => {
      onSent();
      // An open quick question clearly answered is a tap (decision 0046).
      const ask = openAsk(page.talk.messages);
      const tap = ask ? voiceAnswer(ask, text, t) : null;
      if (ask && tap) {
        await post("/api/kobble/explorations/answer", {
          id,
          ask: ask.id,
          ...tap,
        });
        return;
      }
      await post("/api/kobble/explorations/say", {
        id,
        text,
        attached,
        spokenIn: LANGUAGES[language].name,
      });
    });
  });
  useEffect(
    () => () => {
      call.end();
    },
    [call],
  );
  useCoachVoice(call, {
    ...page.talk,
    messages: page.talk.messages.map((said) => spokenWithAsk(said, t)),
    working: page.talk.writing !== null,
  });
  return call;
}
