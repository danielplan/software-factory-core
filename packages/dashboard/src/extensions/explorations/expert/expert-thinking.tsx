// The Expert looking, in the chat, while it thinks: a card in its colour,
// its face at work, what it looks at (the card or the board it was asked
// about from a button, when it was), and a few lines filling in, as its
// answer takes shape.

import { useTranslation } from "react-i18next";

import { KoboldHead } from "@/components/kobold-face";

import { EXPERT } from "./expert-face";
import { useExpertAsk } from "./expert-looking";

const LINES = ["w-11/12", "w-9/12", "w-10/12"];

export function ExpertThinking() {
  const t = useTranslation().t;
  const { asked } = useExpertAsk();
  let what = t("explore.expert.thinking");
  if (asked?.thing === "board") what = t("explore.expert.lookingBoard");
  else if (asked?.title)
    what = t("explore.expert.lookingAt", { title: asked.title });
  return (
    <div
      role="status"
      className="flex w-full max-w-[94%] items-start gap-2 self-start motion-safe:animate-rise"
    >
      <KoboldHead
        size={26}
        hat={EXPERT.hat}
        color={EXPERT.color}
        className="flex-none motion-safe:animate-bob"
      />
      <div className="relative grid min-w-0 flex-1 gap-2 overflow-hidden rounded-xl rounded-tl-md border border-[#6d4ad8]/25 bg-[#f7f4fe] px-3 py-2.5">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/60 to-transparent motion-safe:animate-sweep"
        />
        <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-[#6d4ad8]">
          {what}
          <span aria-hidden className="flex gap-0.5">
            {[0, 1, 2].map((dot) => (
              <span
                key={dot}
                className="size-1.5 rounded-full bg-[#6d4ad8]/60 motion-safe:animate-breathe"
                style={{ animationDelay: `${String(dot * 0.2)}s` }}
              />
            ))}
          </span>
        </p>
        {LINES.map((width, at) => (
          <span
            key={width}
            aria-hidden
            className={`h-2 rounded-full bg-[#6d4ad8]/12 motion-safe:animate-breathe ${width}`}
            style={{ animationDelay: `${String(at * 0.25)}s` }}
          />
        ))}
      </div>
    </div>
  );
}
