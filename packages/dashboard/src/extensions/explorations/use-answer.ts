// Sends a tap on one of Doodle's quick questions.

import { useState } from "react";

import { messageOf, post } from "@/api/client";

import type { Ask } from "./ask-words";

// Sends the tap: what was picked, and the words that go to the chat. What
// was picked stays sent after the server took it: the question folds to it
// once it arrives, and only a refusal frees the answers again.
export function useAnswer(id: string, ask: Ask) {
  const [sent, setSent] = useState<string[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const answer = (
    picked: string[],
    text: string,
    change = false,
    // Under the Expert's question: left to Bolt, not one of its answers.
    toBolt = false,
  ) => {
    setSent(picked);
    setProblem(null);
    post("/api/kobble/explorations/answer", {
      id,
      ask: ask.id,
      picked,
      text,
      change,
      ...(toBolt ? { bolt: true } : {}),
    }).catch((error: unknown) => {
      setSent(null);
      setProblem(messageOf(error));
    });
  };
  return { sent, problem, answer, setSent };
}
