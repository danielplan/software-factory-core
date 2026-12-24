// Under an interactive sketch: what will be sent, in words, and Kobble's own
// Send. Only the team's press sends; once sent it says so, and Send again
// when the sketch was changed.

import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

export type SketchAnswer = { words: string; state: string };

export function SketchSend({
  answer,
  sent,
  send,
}: Readonly<{
  // What the sketch holds now; none before it said.
  answer: SketchAnswer | null;
  sent: SketchAnswer | null;
  send: (answer: SketchAnswer) => void;
}>) {
  const t = useTranslation().t;
  const now = answer ?? sent;
  if (!now) return null;
  const done =
    sent !== null && now.words === sent.words && now.state === sent.state;
  const again = sent === null ? t("sketch.send.send") : t("sketch.send.again");
  return (
    <div className="-mx-3 -mb-3 flex items-center justify-between gap-3 border-t border-line-soft px-3 py-2.5">
      <span
        className="min-w-0 text-[12.5px] break-words text-muted-foreground"
        aria-live="polite"
      >
        {done ? t("sketch.send.sentWords") : t("sketch.send.sends")}{" "}
        <b className="font-semibold text-foreground">{now.words}</b>
      </span>
      <button
        type="button"
        disabled={done}
        className="nodrag inline-flex h-[34px] flex-none items-center gap-1.5 rounded-lg bg-[#0a0a0a] px-4 text-[13px] font-medium text-white hover:bg-[#262626] disabled:bg-[#e3f5ee] disabled:text-[#0b7a6d]"
        onClick={() => {
          send(now);
        }}
      >
        {done && <Check aria-hidden className="size-3.5" />}
        {done ? t("sketch.send.sent") : again}
      </button>
    </div>
  );
}
