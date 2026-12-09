// The button every chat with a kobold ends its box with: Send, also while
// the kobold answers (the words join that answer, steering it), and Stop in
// its place while it answers and nothing is typed. Round and small, the same
// in every box.

import { ArrowUp, Square } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function ChatSend({
  busy,
  typed,
  onStop,
  className,
  label,
}: Readonly<{
  // The kobold is answering.
  busy: boolean;
  // Something is typed to send.
  typed: boolean;
  // A promise back: Stop spins until the kobold was told.
  onStop: () => Promise<unknown>;
  className?: string;
  // Its name, when the place has another Send (Sprocket's window).
  label?: string;
}>) {
  const t = useTranslation().t;
  if (busy && !typed)
    return (
      <Button
        type="button"
        size="icon-sm"
        variant="secondary"
        aria-label={t("chat.stop")}
        title={t("chat.stop")}
        className={cn("rounded-full", className)}
        onClick={onStop}
      >
        <Square aria-hidden className="size-3 fill-current" />
      </Button>
    );
  return (
    <Button
      type="submit"
      size="icon-sm"
      aria-label={label ?? t("chat.send")}
      title={busy ? t("chat.steer") : (label ?? t("chat.send"))}
      className={cn("rounded-full disabled:opacity-30", className)}
      disabled={!typed}
    >
      <ArrowUp aria-hidden className="size-4" />
    </Button>
  );
}
