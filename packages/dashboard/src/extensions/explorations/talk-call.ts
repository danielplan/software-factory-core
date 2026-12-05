// The voice call of an exploration's chat, for the parts under its
// messages that are answered by voice too (decision 0046): what the person
// is saying now, while they speak in a call.

import { createContext, useContext, useSyncExternalStore } from "react";

import { showsVoice } from "@/lib/voice/call";
import type { VoiceCall } from "@/lib/voice/voice-call";

export const TalkCall = createContext<VoiceCall | null>(null);

const NO_CALL = () => () => undefined;
const NOTHING = () => null;

// The words heard so far in the call ("" before any), or null with no call.
export function useHeardInCall(): string | null {
  const call = useContext(TalkCall);
  const state = useSyncExternalStore(
    call?.subscribe ?? NO_CALL,
    call?.current ?? NOTHING,
  );
  const words = useSyncExternalStore(
    call?.subscribeWords ?? NO_CALL,
    call?.currentWords ?? NOTHING,
  );
  if (!state || !showsVoice(state)) return null;
  return words ? `${words.settled} ${words.grey}`.trim() : "";
}
