// Talk, in every box to talk to a kobold: a quiet round microphone that
// starts a voice call with it, at the right before Send.

import { Mic } from "lucide-react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";

export function TalkButton({
  onTalk,
  label,
}: Readonly<{ onTalk: () => void; label?: string }>) {
  const t = useTranslation().t;
  const name = label ?? t("chat.talk");
  return (
    <Button
      type="button"
      size="icon-sm"
      variant="ghost"
      aria-label={name}
      title={name}
      className="ml-auto rounded-full text-muted-foreground"
      onClick={onTalk}
    >
      <Mic aria-hidden className="size-4" />
    </Button>
  );
}
