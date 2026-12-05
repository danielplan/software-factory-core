// Answers to tap in a chat, one per row in one quiet group (decision
// 0044): an icon when it helps, the answer, a plain line under it. One
// answer is sent with a tap; with `several`, ticked ones are sent together
// (or "None of these"). "Own words…" is the last row and becomes a box to
// write in, right there. With `keys`, 1 to 4 pick a row while the person
// is not writing; the numbers show on hover. The same parts serve every
// chat: Doodle's questions, Sprocket's replies.

import { PenLine } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type Choice = { label: string; line?: string; icon?: ReactNode };

export function Choices({
  choices,
  several = false,
  keys = false,
  disabled = false,
  onAnswer,
  onOwnWords,
  className,
}: Readonly<{
  choices: Choice[];
  several?: boolean;
  keys?: boolean;
  disabled?: boolean;
  onAnswer: (picked: string[]) => void;
  // Their own words, written in the last row; no row without it.
  onOwnWords?: (text: string) => void;
  className?: string;
}>) {
  const [ticked, setTicked] = useState<string[]>([]);
  const pick = (label: string) => {
    if (!several) {
      onAnswer([label]);
      return;
    }
    setTicked((was) =>
      was.includes(label)
        ? was.filter((one) => one !== label)
        : [...was, label],
    );
  };
  useNumberKeys(keys && !disabled, choices, pick);
  return (
    <div
      role="group"
      className={cn(
        "group/choices max-w-[440px] overflow-hidden rounded-xl border border-border bg-card",
        className,
      )}
    >
      {choices.map((choice, at) => (
        <ChoiceRow
          key={choice.label}
          choice={choice}
          number={keys ? at + 1 : null}
          ticked={several ? ticked.includes(choice.label) : null}
          disabled={disabled}
          onPick={() => {
            pick(choice.label);
          }}
        />
      ))}
      {onOwnWords && <OwnWordsRow disabled={disabled} onSend={onOwnWords} />}
      {several && (
        <SeveralFoot
          ticked={ticked}
          disabled={disabled}
          onSend={() => {
            onAnswer(ticked);
          }}
          onNone={onOwnWords}
        />
      )}
    </div>
  );
}

const ROW =
  "flex w-full items-center gap-3 border-border-soft px-3 py-2 text-left transition-colors not-first:border-t";

function ChoiceRow({
  choice,
  number,
  ticked,
  disabled,
  onPick,
}: Readonly<{
  choice: Choice;
  number: number | null;
  ticked: boolean | null;
  disabled: boolean;
  onPick: () => void;
}>) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={ticked ?? undefined}
      onClick={onPick}
      className={cn(
        ROW,
        "group/row hover:bg-[#8b8ff0]/8 disabled:opacity-60",
        ticked && "bg-[#8b8ff0]/8",
      )}
    >
      {ticked !== null && <Tick on={ticked} />}
      {choice.icon && (
        <span className="text-muted-foreground group-hover/row:text-[#5b5fd6]">
          {choice.icon}
        </span>
      )}
      <span className="grid min-w-0 flex-1">
        <span className="text-[13px] leading-snug font-medium">
          {choice.label}
        </span>
        {choice.line && (
          <span className="text-[12px] leading-snug text-muted-foreground">
            {choice.line}
          </span>
        )}
      </span>
      {number !== null && (
        <kbd className="grid h-[18px] min-w-[18px] place-items-center rounded-[5px] border border-border text-[11px] text-muted-foreground opacity-0 transition-opacity group-hover/choices:opacity-100">
          {number}
        </kbd>
      )}
    </button>
  );
}

function Tick({ on }: Readonly<{ on: boolean }>) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-4 flex-none place-items-center rounded-[4px] border-[1.5px] transition-colors",
        on ? "border-[#5b5fd6] bg-[#5b5fd6]" : "border-muted-foreground/40",
      )}
    >
      {on && (
        <span className="h-1 w-2 -translate-y-px -rotate-45 border-b-2 border-l-2 border-white" />
      )}
    </span>
  );
}

// The last row: "Own words…", which becomes a box to write in; Enter sends.
function OwnWordsRow({
  disabled,
  onSend,
}: Readonly<{ disabled: boolean; onSend: (text: string) => void }>) {
  const t = useTranslation().t;
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState("");
  if (!writing)
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          setWriting(true);
        }}
        className={cn(ROW, "text-muted-foreground hover:bg-surface")}
      >
        <PenLine aria-hidden className="size-4" />
        <span className="text-[13px]">{t("chat.ask.ownWords")}</span>
      </button>
    );
  return (
    <label className={cn(ROW, "text-muted-foreground")}>
      <PenLine aria-hidden className="size-4" />
      <input
        autoFocus
        value={text}
        disabled={disabled}
        placeholder={t("chat.ask.ownPlaceholder")}
        aria-label={t("chat.ask.ownWords")}
        className="flex-1 bg-transparent text-[13px] text-foreground outline-none placeholder:text-muted-foreground"
        onChange={(event) => {
          setText(event.target.value);
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") setWriting(false);
          if (event.key === "Enter" && text.trim()) onSend(text.trim());
        }}
      />
    </label>
  );
}

function SeveralFoot({
  ticked,
  disabled,
  onSend,
  onNone,
}: Readonly<{
  ticked: string[];
  disabled: boolean;
  onSend: () => void;
  onNone: ((text: string) => void) | undefined;
}>) {
  const t = useTranslation().t;
  return (
    <div className="flex items-center gap-2 border-t border-border-soft bg-surface/50 py-2 pr-2 pl-3">
      <span className="min-w-0 flex-1 truncate text-[12px] text-muted-foreground">
        {ticked.length > 0 ? ticked.join(", ") : t("chat.ask.pickAny")}
      </span>
      {onNone && (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={disabled}
          onClick={() => {
            onNone(t("chat.ask.none"));
          }}
        >
          {t("chat.ask.none")}
        </Button>
      )}
      <Button
        type="button"
        size="sm"
        disabled={disabled || ticked.length === 0}
        onClick={onSend}
      >
        {t("chat.ask.send", { count: ticked.length })}
      </Button>
    </div>
  );
}

// 1 to 4 pick a row, unless the person is writing somewhere.
function useNumberKeys(
  on: boolean,
  choices: Choice[],
  pick: (label: string) => void,
): void {
  useEffect(() => {
    if (!on) return;
    const pressed = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isWriting(event.target)) return;
      const choice = choices[Number(event.key) - 1];
      if (!choice) return;
      event.preventDefault();
      pick(choice.label);
    };
    globalThis.addEventListener("keydown", pressed);
    return () => {
      globalThis.removeEventListener("keydown", pressed);
    };
  }, [on, choices, pick]);
}

function isWriting(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
  );
}
