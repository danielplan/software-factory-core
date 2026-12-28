// What the Expert noticed, as it stands over its question, under Doodle's
// question or in the chat: its face and name in one row with Why?, and its
// words at the left edge under them. Answered, one quiet line stays, which
// still opens Why?.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { ExpertNote } from "../../../../../core/src/kobble/expert-findings.ts";
import { AgentName } from "../agent-name";
import { ExpertHead } from "./expert-head";
import { WhyPopup } from "./why-popup";

// The violet box everything of the Expert's stands in.
export const EXPERT_BOX =
  "rounded-[13px] border border-[#6d4ad8]/25 bg-[#f7f4fe] p-3";

export function NoteWords({ note }: Readonly<{ note: ExpertNote }>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  return (
    <div className="grid gap-1.5 text-[13px]">
      <span className="flex items-center gap-2">
        <ExpertHead size={26} />
        <AgentName
          agent="expert"
          className="text-[13px] font-semibold text-[#6d4ad8]"
        >
          {t("expert.name")}
        </AgentName>
        {note.why && (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => {
              setOpen(true);
            }}
            className="-my-1 -mr-1 ml-auto flex min-h-7 items-center rounded-md px-1.5 text-[12px] font-medium text-[#6d4ad8] hover:bg-[#6d4ad8]/10"
          >
            {t("expert.why")}
          </button>
        )}
      </span>
      <p className="leading-[1.45]">{note.what || t("expert.cannot")}</p>
      <WhyPopup note={note} open={open} onOpen={setOpen} />
    </div>
  );
}

export function ExpertAsked({ note }: Readonly<{ note: ExpertNote }>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        disabled={!note.why}
        onClick={() => {
          setOpen(true);
        }}
        className="flex w-fit items-center gap-1.5 text-left text-[12px] text-muted-foreground enabled:hover:text-foreground"
      >
        <ExpertHead />
        {t("expert.asked")}
      </button>
      <WhyPopup note={note} open={open} onOpen={setOpen} />
    </>
  );
}
