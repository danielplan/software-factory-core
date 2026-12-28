// Why?, opened: the Expert's page to skim. Nothing is answered here: the
// answers stay in the box.

import { useTranslation } from "react-i18next";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

import type { ExpertNote } from "../../../../../core/src/kobble/expert-findings.ts";
import { ExpertHead } from "./expert-head";
import { WhyPage } from "./why-page";

export function WhyPopup({
  note,
  open,
  onOpen,
}: Readonly<{
  note: ExpertNote;
  open: boolean;
  onOpen: (open: boolean) => void;
}>) {
  const t = useTranslation().t;
  return (
    <Dialog open={open} onOpenChange={onOpen}>
      <DialogContent className="max-h-[88dvh] content-start gap-4 overflow-y-auto sm:max-w-[620px]">
        <div className="grid gap-1.5 pr-8">
          <span className="flex items-center gap-2 text-[13px] font-semibold text-[#6d4ad8]">
            <ExpertHead size={26} />
            {t("expert.name")}
          </span>
          <DialogTitle className="text-[17px] leading-snug">
            {note.title}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t("expert.whyAbout")}
          </DialogDescription>
        </div>
        <WhyPage html={note.why} />
      </DialogContent>
    </Dialog>
  );
}
