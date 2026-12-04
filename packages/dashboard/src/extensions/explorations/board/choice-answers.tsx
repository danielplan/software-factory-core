// A choice answered in its own way: tick several options, sort each into
// now, later or not, put them in order, or pick a number on a scale (with
// what a few values mean). Each answer is kept on the board as it is given;
// Submit, the card's button, says it in the conversation once the person is
// done (it waits for an answer, and after it says Submitted until the answer
// changes). Under any choice: the part of the plan it decides and the pages
// its facts came from, with the day they were read.

import { ArrowDown, ArrowUp, Check, ExternalLink } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { Amount } from "./amount-answer";
import { startOf } from "./amount-scale";
import type { ThingNode } from "./nodes";
import { MoreText } from "./more-text";
import { cellsOf, MOST_DIFFERENCE } from "./option-text";
import { RecommendedBadge } from "./recommended-badge";

type Choice = Extract<ThingNode["data"]["thing"], { kind: "choice" }>;
type Option = Choice["options"][number];
type Act = (path: string, body: Record<string, unknown>) => Promise<unknown>;
const SCOPES = ["now", "later", "not"] as const;

const ON = "bg-[#e3f5ee] shadow-[inset_0_0_0_1.5px_#12a594]";

function answeredYet(choice: Choice): boolean {
  switch (choice.mode) {
    case "several":
      return choice.picked !== undefined;
    case "scope":
      return Object.keys(choice.scope ?? {}).length > 0;
    case "order":
      return choice.order !== undefined;
    case "amount":
      // Always: its slider starts on a value (amount-scale.ts).
      return choice.amount !== undefined;
    default:
      return false;
  }
}

export function ChoiceAnswer({
  thing,
  act,
}: Readonly<{ thing: Choice; act: Act }>) {
  const t = useTranslation().t;
  // The answer last submitted: Submit comes back once it changes.
  const given = givenOf(thing);
  const [told, setTold] = useState<string | null>(null);
  const answer = (given: Record<string, unknown>) =>
    act("board", { do: { act: "answer", id: thing.id, ...given } });
  const submit = async () => {
    // A slider not moved yet gives the value it starts on.
    const start =
      thing.amount && thing.amount.value === null
        ? startOf(thing.amount)
        : null;
    if (start !== null) await answer({ value: start });
    await act("board", { do: { act: "tell", id: thing.id } });
    setTold(givenOf(thing, start));
  };
  return (
    <div className="nodrag grid gap-1.5">
      {thing.mode === "several" && <Several thing={thing} answer={answer} />}
      {thing.mode === "scope" && <Scoped thing={thing} answer={answer} />}
      {thing.mode === "order" && <Ordered thing={thing} answer={answer} />}
      {thing.mode === "amount" && <Amount thing={thing} answer={answer} />}
      <Button
        size="pill-sm"
        className="justify-self-start"
        disabled={!answeredYet(thing) || told === given}
        onClick={submit}
      >
        {told === given && <Check aria-hidden />}
        {t(told === given ? "explore.board.submitted" : "explore.board.submit")}
      </Button>
    </div>
  );
}

// The answer given so far, to see when it changes; with the value a
// slider gives when it was not moved.
function givenOf(choice: Choice, start: number | null = null): string {
  return JSON.stringify([
    choice.picked,
    choice.scope,
    choice.order,
    choice.amount?.value ?? start,
  ]);
}

function OptionWords({
  thing,
  option,
}: Readonly<{ thing: Choice; option: Option }>) {
  const cells = cellsOf(thing.points, option.key);
  // Shown whole: the short name, its one-line difference and the table's
  // cells; only an older, longer difference is folded, with a More.
  return (
    <span className="grid min-w-0 flex-1 gap-0.5 text-left">
      <span className="font-medium break-words">
        <span className="mr-1.5 text-[11px] font-semibold text-wash-foreground">
          {option.key}
        </span>
        {option.name}
      </span>
      {thing.recommended === option.key && <RecommendedBadge />}
      {option.difference && (
        <MoreText
          text={option.difference}
          most={MOST_DIFFERENCE}
          className="text-[11.5px] text-muted-foreground"
        />
      )}
      {cells && (
        <span className="text-[11.5px] break-words text-faint">{cells}</span>
      )}
    </span>
  );
}

type Answer = (given: Record<string, unknown>) => Promise<unknown>;

function Several({
  thing,
  answer,
}: Readonly<{ thing: Choice; answer: Answer }>) {
  const picked = thing.picked ?? [];
  return thing.options.map((option) => {
    const on = picked.includes(option.key);
    return (
      <label
        key={option.key}
        className={cn(
          "flex cursor-pointer items-start gap-2 rounded-[10px] px-2 py-[7px]",
          on ? ON : "bg-ground",
        )}
      >
        <input
          type="checkbox"
          checked={on}
          onChange={() => {
            void answer({
              picked: on
                ? picked.filter((one) => one !== option.key)
                : [...picked, option.key],
            });
          }}
          className="mt-0.5 size-3.5 flex-none accent-[#12a594]"
        />
        <OptionWords thing={thing} option={option} />
      </label>
    );
  });
}

function Scoped({
  thing,
  answer,
}: Readonly<{ thing: Choice; answer: Answer }>) {
  const t = useTranslation().t;
  return thing.options.map((option) => (
    <div
      key={option.key}
      className="flex items-start gap-2 rounded-[10px] bg-ground px-2 py-[7px]"
    >
      <OptionWords thing={thing} option={option} />
      <span
        role="group"
        aria-label={option.name}
        className="inline-flex flex-none overflow-hidden rounded-md shadow-[inset_0_0_0_1px_var(--line-soft)]"
      >
        {SCOPES.map((scope) => {
          const on = thing.scope?.[option.key] === scope;
          return (
            <button
              key={scope}
              type="button"
              aria-pressed={on}
              onClick={() => {
                void answer({ scope: { [option.key]: scope } });
              }}
              className={cn(
                "px-2 py-1 text-[11px] font-medium",
                on ? "bg-[#12a594] text-white" : "text-muted-foreground",
              )}
            >
              {t(`explore.board.scope.${scope}`)}
            </button>
          );
        })}
      </span>
    </div>
  ));
}

function Ordered({
  thing,
  answer,
}: Readonly<{ thing: Choice; answer: Answer }>) {
  const t = useTranslation().t;
  const order = thing.order ?? thing.options.map((one) => one.key);
  const move = (at: number, by: number) => {
    const next = [...order];
    const [moved] = next.splice(at, 1);
    if (moved) next.splice(at + by, 0, moved);
    void answer({ order: next });
  };
  return order.map((key, at) => {
    const option = thing.options.find((one) => one.key === key);
    if (!option) return null;
    return (
      <div
        key={key}
        className="flex items-start gap-2 rounded-[10px] bg-ground px-2 py-[7px]"
      >
        <span className="grid size-5 flex-none place-items-center rounded-md bg-card text-[11px] font-semibold">
          {at + 1}
        </span>
        <OptionWords thing={thing} option={option} />
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={at === 0}
          aria-label={t("explore.board.moveUp", { name: option.name })}
          onClick={() => {
            move(at, -1);
          }}
        >
          <ArrowUp aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={at === order.length - 1}
          aria-label={t("explore.board.moveDown", { name: option.name })}
          onClick={() => {
            move(at, 1);
          }}
        >
          <ArrowDown aria-hidden />
        </Button>
      </div>
    );
  });
}

// The pages a choice's facts came from.
export function ChoiceFoot({ thing }: Readonly<{ thing: Choice }>) {
  const t = useTranslation().t;
  if (!thing.sources?.length) return null;
  return (
    <div className="nodrag grid gap-1 pt-1 text-[11.5px]">
      {thing.sources.map((source) => (
        <a
          key={source.url}
          href={source.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-w-0 items-center gap-1 text-blue hover:underline"
        >
          <ExternalLink aria-hidden className="size-3 flex-none" />
          <span className="truncate">{source.title}</span>
          <span className="flex-none text-faint">
            {t("explore.board.checked", { day: source.checked })}
          </span>
        </a>
      ))}
    </div>
  );
}
