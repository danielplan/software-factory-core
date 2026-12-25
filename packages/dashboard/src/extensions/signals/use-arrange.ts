// What a person does to arrange the tickets: plan one next or not, move it to
// another place (by dragging or with the keyboard), edit it, move a signal,
// put a dismissed one back.

import { messageOf, post } from "@/api/client";

export type Arrange = ReturnType<typeof arrangeWith>;

export type PlaceAsk = {
  group: string;
  next: boolean;
  topic?: string | null;
  before: string | null;
};

export function arrangeWith(onSaid: (said: string) => void) {
  const send = (route: string, body: object) =>
    post(`/api/kobble/signals/${route}`, body).then(
      () => true,
      (error: unknown) => {
        onSaid(messageOf(error));
        return false;
      },
    );
  return {
    place: (ask: PlaceAsk) => send("group/place", ask),
    edit: (ask: {
      group: string;
      title: string;
      detail: string;
      topic: string;
    }) => send("group/edit", ask),
    move: (signal: string, to: string | null) => send("move", { signal, to }),
    putBack: (at: string) => send("back", { at }),
    takeBack: (at: string) => send("take-back", { at }),
  };
}
