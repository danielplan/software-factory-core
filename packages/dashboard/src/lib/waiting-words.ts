// The person's words said while a kobold worked and not taken in yet sit
// at the end of the conversation, marked (the server keeps them there);
// the answer being written is shown above them, so the chat reads in the
// order things happen.

type Maybe = { waiting?: boolean };

// The index from which the messages are waiting (their length when none).
export function waitingFrom(messages: readonly Maybe[]): number {
  const at = messages.findIndex((message) => message.waiting);
  return at < 0 ? messages.length : at;
}
