// Ask for a change, on a card in Review: what to change, in the owner's
// words; sent, the card goes back to To do and the builder walks its line
// again on the same branch, updating the same pull request. A card in
// Review is never changed by comments written on the pull request.

import { PencilLine, Send } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { FIELD_AREA } from "@/lib/field-style";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { Heading } from "./card-history";

export function ChangeBox({
  number,
  onSent,
}: Readonly<{ number: number; onSent: () => unknown }>) {
  const t = useTranslation().t;
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const send = () => {
    setSending(true);
    setProblem(null);
    post("/api/kobble/factory/change", { number, text }).then(
      () => {
        setSending(false);
        setText("");
        post("/api/work/refresh").catch(() => undefined);
        onSent();
      },
      (error: unknown) => {
        setSending(false);
        setProblem(messageOf(error));
      },
    );
  };
  return (
    <section className="grid gap-2">
      <Heading icon={PencilLine}>{t("factory.change.title")}</Heading>
      <p className="text-xs text-muted-foreground">
        {t("factory.change.about")}
      </p>
      <textarea
        aria-label={t("factory.change.title")}
        placeholder={t("factory.change.placeholder")}
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
        rows={3}
        className={cn(FIELD_AREA, "resize-y text-[13px]")}
      />
      {problem && <p className="text-xs text-destructive">{problem}</p>}
      <Button
        size="pill-sm"
        className="w-fit"
        busy={sending}
        disabled={text.trim() === ""}
        onClick={send}
      >
        <Send aria-hidden className="size-3.5" />
        {t("factory.change.send")}
      </Button>
    </section>
  );
}
