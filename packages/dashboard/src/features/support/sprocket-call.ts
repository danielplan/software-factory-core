// The voice call with Sprocket in its window, as with Doodle and the setup
// coach: what the person says goes to Sprocket as a question, from the
// page they are on, and its answers are read out loud. It ends when the
// box goes.

import { useEffect, useState } from "react";

import { post } from "@/api/client";
import type { SupportView } from "@/api/schemas/support";
import { useCoachVoice } from "@/hooks/voice/use-coach-voice";
import type { Page } from "@/lib/routes";
import { VoiceCall } from "@/lib/voice/voice-call";

import { askMode } from "./tell-kobold";

export function useSprocketCall(
  page: Page,
  where: string,
  support: SupportView | null | undefined,
): VoiceCall {
  const [call] = useState(() => new VoiceCall());
  useEffect(() => {
    call.sendTo(async (text) => {
      askMode(where, false);
      await post("/api/kobble/support", { text, page });
    });
  });
  useEffect(
    () => () => {
      call.end();
    },
    [call],
  );
  useCoachVoice(call, {
    messages: support?.messages ?? [],
    writing: support?.writing ?? null,
    working: (support?.writing ?? null) !== null,
    problem: support?.problem ?? null,
  });
  return call;
}
