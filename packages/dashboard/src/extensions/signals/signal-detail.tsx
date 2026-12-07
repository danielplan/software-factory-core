// One signal picked, beside the list: who said it and where, its words,
// where a test found it, what exists for it already, and Fix (Bolt's plan
// first, in a popup), Explore (or Add to) and Dismiss.

import { FlaskConical, Wrench, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post, type SignalRow } from "@/api/client";
import { Markdown } from "@/components/markdown";
import { CARD, FaceOf, TypeChip } from "@/components/page-bits";
import { Button } from "@/components/ui/button";
import {
  type Act,
  agoOf,
  doneWords,
  exploreWords,
  primaryOf,
  whoOf,
} from "@/lib/signals-view";
import { cn } from "@/lib/utils";

import { Already } from "./already";
import { FeedbackExtras } from "./feedback-extras";
import { FixDialog } from "./fix-dialog";
import { ReproOf } from "./repro";
import { StepOf } from "./step";

// A button pressed on a signal: busy meanwhile, then what it did, or why
// it could not.
function useAct(
  signal: SignalRow,
  onDone: (said: string) => void,
  onFailed: (said: string) => void,
) {
  const [busy, setBusy] = useState<Act | null>(null);
  const t = useTranslation().t;
  const act = (what: Act) => {
    setBusy(what);
    post(`/api/kobble/signals/${what}`, { id: signal.id }).then(
      (answer) => {
        onDone(doneWords(what, signal, answer, t));
      },
      (error: unknown) => {
        setBusy(null);
        onFailed(messageOf(error));
      },
    );
  };
  return { busy, act };
}

export function SignalDetail({
  signal,
  now,
  onDone,
  onFailed,
}: Readonly<{
  signal: SignalRow;
  now: Date;
  onDone: (said: string) => void;
  onFailed: (said: string) => void;
}>) {
  const { busy, act } = useAct(signal, onDone, onFailed);
  const [fixing, setFixing] = useState(false);
  const t = useTranslation().t;
  const primary = primaryOf(signal);
  const button = (what: Act, words: string, dark: boolean) => (
    <Button
      variant={dark ? "default" : "ring"}
      size="pill"
      busy={busy === what}
      disabled={busy !== null}
      className={cn(what === "dismiss" && "ml-auto")}
      onClick={() => {
        if (what === "fix") setFixing(true);
        else act(what);
      }}
    >
      {what === "fix" && <Wrench aria-hidden />}
      {what === "explore" && <FlaskConical aria-hidden />}
      {what === "dismiss" && <X aria-hidden />}
      {words}
    </Button>
  );
  return (
    <article
      aria-label={t("signals.signal", { id: signal.id })}
      className={cn(CARD, "px-7 py-[26px] max-sm:px-5")}
    >
      <header className="flex items-center gap-2.5">
        <FaceOf face={signal.personaFace} size={36} />
        <span className="grid min-w-0 flex-1">
          <span className="truncate font-semibold">{whoOf(signal, t)}</span>
          <span className="text-[12.5px] text-muted-foreground">
            {t(`words.sources.${signal.source}`)} · {agoOf(signal.at, now, t)}
          </span>
        </span>
        <TypeChip type={signal.type} />
      </header>
      <div className="mt-5 mb-[22px] text-base leading-normal tracking-[-0.01em]">
        <Markdown text={signal.text} />
        <StepOf signal={signal} link />
        <ReproOf signal={signal} />
      </div>
      {signal.source === "feedback" && <FeedbackExtras signal={signal} />}
      <Already signal={signal} />
      {fixing && (
        <FixDialog
          ids={[signal.id]}
          text={signal.text}
          onClose={setFixing}
          onDone={onDone}
          onFailed={onFailed}
        />
      )}
      <div className="flex flex-wrap gap-2.5">
        {button("fix", t("signals.fix"), primary === "fix")}
        {button("explore", exploreWords(signal, t), primary === "explore")}
        {button("dismiss", t("signals.dismiss"), false)}
      </div>
    </article>
  );
}
