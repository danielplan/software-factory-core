// Words the board starts in the chat box: the board is only clicked, never
// typed on, so a tap there (an open spot in a drawing) attaches its thing
// and puts the start of a sentence in the chat box, with the cursor after it.

import { type RefObject, useCallback, useEffect } from "react";

type Draft = { thing: string; text: string };

const DRAFT = "kobble:chat-draft";

export function startDraft(draft: Draft): void {
  window.dispatchEvent(new CustomEvent<Draft>(DRAFT, { detail: draft }));
}

export function useDraftStarted(on: (draft: Draft) => void): void {
  useEffect(() => {
    const heard = (event: Event) => {
      on((event as CustomEvent<Draft>).detail);
    };
    window.addEventListener(DRAFT, heard);
    return () => {
      window.removeEventListener(DRAFT, heard);
    };
  }, [on]);
}

// The page: the thing the board started words about goes with them.
export function useAttachOnDraft(
  attach: (update: (now: string[]) => string[]) => void,
): void {
  useDraftStarted(
    useCallback(
      (draft: Draft) => {
        attach((now) =>
          now.includes(draft.thing) ? now : [...now, draft.thing],
        );
      },
      [attach],
    ),
  );
}

// The chat box: the words go in, with the cursor after them.
export function useDraftInBox(
  box: RefObject<HTMLTextAreaElement | null>,
  setText: (text: string) => void,
): void {
  useDraftStarted(
    useCallback(
      (draft: Draft) => {
        setText(draft.text);
        requestAnimationFrame(() => {
          box.current?.focus();
          box.current?.setSelectionRange(draft.text.length, draft.text.length);
        });
      },
      [box, setText],
    ),
  );
}
