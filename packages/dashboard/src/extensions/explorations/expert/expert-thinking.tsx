// "Expert is thinking…" in the chat while the Expert looks, like someone
// typing: its face and three dots.

import { useTranslation } from "react-i18next";

import { KoboldHead } from "@/components/kobold-face";

import { EXPERT } from "./expert-face";

export function ExpertThinking() {
  const t = useTranslation().t;
  return (
    <p className="flex items-center gap-2 self-start text-[12.5px] text-muted-foreground">
      <KoboldHead
        size={22}
        hat={EXPERT.hat}
        color={EXPERT.color}
        className="motion-safe:animate-bob"
      />
      {t("explore.expert.thinking")}
      <span aria-hidden className="flex gap-0.5">
        {[0, 1, 2].map((dot) => (
          <span
            key={dot}
            className="size-1.5 rounded-full bg-muted-foreground motion-safe:animate-breathe"
            style={{ animationDelay: `${String(dot * 0.2)}s` }}
          />
        ))}
      </span>
    </p>
  );
}
