// A card opened large, over the board.

import { Maximize2 } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

export function CardBigger({
  title,
  children,
}: Readonly<{ title: string; children: ReactNode }>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label={t("explore.card.bigger")}
        title={t("explore.card.bigger")}
        className="nodrag grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-hover hover:text-foreground"
        onClick={() => {
          setOpen(true);
        }}
      >
        <Maximize2 aria-hidden className="size-3.5" />
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-[900px]">
          <DialogTitle className="pr-8 text-[15px] leading-snug break-words">
            {title}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {t("explore.card.biggerAbout")}
          </DialogDescription>
          {children}
        </DialogContent>
      </Dialog>
    </>
  );
}
