// The Expert's question before the drawing, as a chat message: the
// question, and why it asks ("I'm asking because the plan assumes …"). No
// buttons: the team answers by writing in the chat, or "skip". While it is
// open a quiet line says so; once the team has spoken it is just a message.

import { CornerDownRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";

import { Member } from "./expert-member";

type Said = ExplorationPage["talk"]["messages"][number];

export function QuestionSaid({ said }: Readonly<{ said: Said }>) {
  const t = useTranslation().t;
  const { question } = said;
  if (!question) return null;
  return (
    <Member>
      <div className="grid gap-1 rounded-xl rounded-tl-md bg-[#f7f4fe] px-3 py-2">
        <p className="font-medium text-foreground">{said.text}</p>
        <p className="text-[12px] text-muted-foreground">
          {t("expert.question.because", { takes: question.takes })}
        </p>
        {!question.answered && (
          <p className="flex items-start gap-1.5 text-[12px] text-muted-foreground">
            <CornerDownRight aria-hidden className="mt-0.5 size-3 flex-none" />
            {t("expert.question.answer")}
          </p>
        )}
      </div>
    </Member>
  );
}
