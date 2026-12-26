// A button's work on the Shipping page: posted, then the releases read
// again, with what went wrong kept to show.

import { useState } from "react";

import { messageOf, post } from "@/api/client";
import { queryClient } from "@/api/query";

export const RELEASES_KEY = ["/api/releases"];

export function useAction() {
  const [working, setWorking] = useState(false);
  const [said, say] = useState<string | null>(null);
  const ask = (path: string, body: object, done?: () => void) => {
    setWorking(true);
    say(null);
    void post(path, body)
      .then(
        () => {
          done?.();
        },
        (error: unknown) => {
          say(messageOf(error));
        },
      )
      .then(() => queryClient.invalidateQueries({ queryKey: RELEASES_KEY }))
      .finally(() => {
        setWorking(false);
      });
  };
  return { working, said, ask };
}
