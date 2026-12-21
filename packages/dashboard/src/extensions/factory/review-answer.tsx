// The one answer on top of a card in Review (answer-look.ts): what to do
// next, one or two plain sentences under it, and one main button: Merge, "I
// tried it, it works", Check again, or Send back to the builder. Merge can
// always be pressed: when it is not the main button it is the quieter one and
// asks first with the same sentence. What was not seen is folded under it
// (not-seen.tsx), what was proven under that (proof-list.tsx).

import {
  CircleAlert,
  CircleCheck,
  CircleQuestionMark,
  FlaskConical,
  GitMerge,
  RefreshCw,
  Send,
  type LucideIcon,
} from "lucide-react";
import type { TFunction } from "i18next";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import type { CardPanel } from "@/api/schemas/factory";
import { Button } from "@/components/ui/button";
import { FIELD_AREA } from "@/lib/field-style";
import { cn } from "@/lib/utils";

import {
  type AnswerKind,
  asksBeforeMerge,
  LOOKS,
  type Main,
  sentenceOf,
} from "./answer-look";
import type { TryIt } from "./use-try-it";
import { useMerge } from "./use-merge";

const ICON: Record<AnswerKind, LucideIcon> = {
  ready: CircleCheck,
  safe: CircleCheck,
  "try-first": CircleQuestionMark,
  "check-again": RefreshCw,
  broken: CircleAlert,
};

const FRAME = {
  green: "border-success/40 bg-success/[0.07]",
  amber: "border-warning/40 bg-warning/[0.07]",
  red: "border-type-bug/40 bg-type-bug/[0.06]",
  blue: "border-blue/40 bg-blue/[0.06]",
  grey: "border-border bg-ground",
} as const;

// A call to the server that puts the card on its way: the page then reads
// the card again (it is being checked, or back with the builder).
function useAct(number: number, onSent: () => unknown) {
  const [problem, setProblem] = useState<string | null>(null);
  const act = (path: string, body: object = {}) =>
    post(`/api/kobble/factory/${path}`, { number, ...body }).then(
      () => {
        setProblem(null);
        post("/api/work/refresh").catch(() => undefined);
        onSent();
      },
      (error: unknown) => {
        setProblem(messageOf(error));
      },
    );
  return { act, problem };
}

type Button = {
  label: string;
  icon: LucideIcon;
  press: () => unknown;
  busy?: boolean;
};

export function ReviewAnswer({
  panel,
  onSent,
  tryIt,
}: Readonly<{ panel: CardPanel; onSent: () => unknown; tryIt: TryIt }>) {
  const { t, i18n } = useTranslation();
  const { act, problem } = useAct(panel.number, onSent);
  const answer = panel.answer;
  const sentence = answer
    ? sentenceOf(
        answer,
        panel.notSeen.map((one) => one.what),
        panel.proof?.promises.length ?? null,
        t,
        i18n.language,
      )
    : "";
  const merge = useMerge(
    panel.number,
    answer && asksBeforeMerge(answer.kind)
      ? [sentence || t(`factory.answer.${answer.kind}`)]
      : [],
    onSent,
  );
  if (!answer) return null;
  const canMerge = panel.pullRequest?.canMerge === true;
  const { tint } = LOOKS[answer.kind];
  const shown = problem ?? merge.problem;
  return (
    <section
      aria-label={t("factory.answer.title")}
      className={cn("grid gap-3 rounded-xl border p-4", FRAME[tint])}
    >
      <Words kind={answer.kind} sentence={sentence} />
      <AnswerButtons
        kind={answer.kind}
        canMerge={canMerge}
        canTry={tryIt.view?.canRun === true}
        press={{ merge: merge.press, act, tryIt: tryIt.press }}
        merging={merge.busy}
      />
      {merge.ask}
      {shown && <p className="text-[13px] text-destructive">{shown}</p>}
    </section>
  );
}

function Words({
  kind,
  sentence,
}: Readonly<{ kind: AnswerKind; sentence: string }>) {
  const t = useTranslation().t;
  const Icon = ICON[kind];
  return (
    <div className="grid gap-1">
      <h3 className="flex items-center gap-2 text-base font-semibold">
        <Icon aria-hidden className="size-5 flex-none" />
        {t(`factory.answer.${kind}`)}
      </h3>
      {sentence && <p className="text-[13px] break-words">{sentence}</p>}
    </div>
  );
}

// Merge says it is at work while it is.
function mergeButton(t: TFunction, press: () => void, busy: boolean): Button {
  const label = t(busy ? "factory.panel.merging" : "factory.panel.merge");
  return { label, icon: GitMerge, press, busy };
}

// The main button of the answer, and Merge, quieter beside it when it is not
// the main one. A fault sent back takes the owner's own sentence with it.
function AnswerButtons({
  kind,
  canMerge,
  canTry,
  press,
  merging,
}: Readonly<{
  kind: AnswerKind;
  // A merge is on its way.
  merging: boolean;
  canMerge: boolean;
  // The project has a page the card's version can run (Try it).
  canTry: boolean;
  press: {
    merge: () => void;
    act: (path: string, body?: object) => unknown;
    tryIt: () => void;
  };
}>) {
  const t = useTranslation().t;
  const [added, setAdded] = useState("");
  const buttons: Record<Main, Button> = {
    try: {
      label: t("tryIt.button"),
      icon: FlaskConical,
      press: press.tryIt,
    },
    merge: mergeButton(t, press.merge, merging),
    tried: {
      label: t("factory.answer.tried"),
      icon: CircleCheck,
      press: () => press.act("tried"),
    },
    "check-again": {
      label: t("factory.answer.checkAgain"),
      icon: RefreshCw,
      press: () => press.act("check-again"),
    },
    "send-back": {
      label: t("factory.answer.sendBack"),
      icon: Send,
      press: () => press.act("send-back", { text: added }),
    },
  };
  // Try it is the main button only where it can run.
  const main =
    LOOKS[kind].main === "try" && !canTry ? "tried" : LOOKS[kind].main;
  const quiet = [
    ...(main !== "try" && canTry ? (["try"] as const) : []),
    ...(kind === "try-first" && main === "try" ? (["tried"] as const) : []),
    ...(main !== "merge" && canMerge ? (["merge"] as const) : []),
  ];
  return (
    <>
      {kind === "broken" && (
        <textarea
          aria-label={t("factory.answer.addLabel")}
          placeholder={t("factory.answer.addPlaceholder")}
          value={added}
          onChange={(event) => {
            setAdded(event.target.value);
          }}
          rows={2}
          className={cn(FIELD_AREA, "resize-y")}
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        {/* Merge as the main button needs a pull request Kobble can merge. */}
        {(main !== "merge" || canMerge) && <Pressed {...buttons[main]} />}
        {quiet.map((one) => (
          <Pressed key={one} {...buttons[one]} quiet />
        ))}
      </div>
    </>
  );
}

// The main button, or Merge as the quieter one beside it.
function Pressed({
  label,
  icon: Icon,
  press,
  busy = false,
  quiet = false,
}: Readonly<Button & { quiet?: boolean }>) {
  return (
    <Button
      size="pill"
      variant={quiet ? "outline" : "default"}
      busy={busy}
      onClick={press}
    >
      <Icon aria-hidden />
      {label}
    </Button>
  );
}
