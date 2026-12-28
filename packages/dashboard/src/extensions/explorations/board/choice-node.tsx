// A choice on the board: the question and its options. Click one to pick it
// (again to take it back), and the kobold goes on, making its prototype when
// that helps; the one the kobold recommends and those with a prototype say
// so. With its trade-offs (points), the options stand side by side as the
// columns of a table, a row per point and a cell per option, with lines
// between the rows and the columns; the chosen one softly green. A table the
// chat asks about (decision 0110) is one face of that question: a tap on a
// column answers it, and it says whether it still waits. A choice
// answered in its own way (several, scope, order, amount) shows its own
// answer (choice-answers.tsx). Its words are shown whole, wrapped, however
// long: an option's name and its line, the table's labels and cells.

import { SuggestedBadge, suggestedFrame } from "@/components/suggested";
import type { NodeProps } from "@xyflow/react";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { choiceOpen } from "../hand-off-needs";
import { ChoiceAnswer, ChoiceFoot } from "./choice-answers";
import { Frame, useBoardDo } from "./frame";
import type { ThingNode } from "./nodes";
import { questionOf } from "./question";
import { runsApp } from "../running.ts";

type Choice = Extract<ThingNode["data"]["thing"], { kind: "choice" }>;
type Option = Choice["options"][number];
type Shown = {
  thing: Choice;
  made: Set<string>;
  choose: (key: string) => void;
  // The chat asks about it.
  asked: boolean;
};

const CHOSEN = "bg-[#e3f5ee]";
// The table's grid: lines between rows and columns, no frame around it.
const LINE = "border-foreground/[0.13]";
const COLUMN_LINE = `border-l ${LINE}`;

export function ChoiceNode({ data }: NodeProps<ThingNode>) {
  const t = useTranslation().t;
  const { thing, page } = data;
  const act = useBoardDo(page.exploration.id);
  if (thing.kind !== "choice") return null;
  // This choice's options that have a prototype: the variants of the
  // prototypes its arrows lead to, or (older boards) the arrows' labels.
  const made = new Set(
    page.board.links.flatMap((link) => {
      if (link.from !== thing.id) return [];
      const to = page.board.things.find((one) => one.id === link.to);
      if (!to || !runsApp(to)) return [];
      return to.variants?.map((one) => one.key) ?? [link.label];
    }),
  );
  const choose = (key: string) => {
    void act("board", {
      do: {
        act: "choose",
        id: thing.id,
        option: thing.chosen === key ? null : key,
      },
    });
  };
  const asked = questionOf(page, thing.id) !== undefined;
  const shown = { thing, made, choose, asked };
  const own = thing.mode !== undefined && thing.mode !== "one";
  const table = !own && Boolean(thing.points?.length);
  return (
    <Frame
      data={data}
      title={thing.title}
      kindAs={table ? t("explore.board.comparison") : undefined}
      waiting={table ? stateOf(thing) : undefined}
    >
      {/* A choice of before is only read. */}
      <div inert className="contents [&_[data-slot=button]]:hidden">
        {own && <ChoiceAnswer thing={thing} act={act} />}
        {!own &&
          (thing.points?.length ? (
            <ChoiceTable {...shown} />
          ) : (
            thing.options.map((option) => (
              <OptionRow key={option.key} option={option} {...shown} />
            ))
          ))}
      </div>
      <ChoiceFoot thing={thing} />
    </Frame>
  );
}

const stateOf = (thing: Choice) =>
  choiceOpen(thing) ? ("waiting" as const) : ("answered" as const);

// An option as a row of the list (a choice without points): its name to
// click, its difference under it.
function OptionRow({
  option,
  thing,
  made,
  choose,
}: Shown & { option: Option }) {
  const chosen = thing.chosen === option.key;
  const suggested = thing.recommended === option.key;
  return (
    <div
      className={cn(
        "nodrag grid gap-0.5 rounded-[10px] border border-transparent px-2 py-[7px]",
        chosen ? `${CHOSEN} shadow-[inset_0_0_0_1.5px_#12a594]` : "bg-ground",
        suggestedFrame(suggested && !chosen, !!thing.chosen),
      )}
    >
      <span className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          aria-pressed={chosen}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
          onClick={() => {
            choose(option.key);
          }}
        >
          <Letter option={option} chosen={chosen} />
          <span className="grid min-w-0 flex-1">
            <span className={cn("break-words", chosen && "font-semibold")}>
              {option.name}
              {suggested && <SuggestedBadge className="ml-1.5" />}
            </span>
          </span>
        </button>
        {made.has(option.key) && <HasPrototype className="flex-none" />}
      </span>
      <Difference option={option} className="pl-7" />
    </div>
  );
}

// What an option means, one line under its name.
function Difference({
  option,
  className,
}: Readonly<{ option: Option; className?: string }>) {
  if (!option.difference) return null;
  return (
    <span
      className={cn(
        "block min-w-0 text-[11.5px] break-words text-muted-foreground",
        className,
      )}
    >
      {option.difference}
    </span>
  );
}

function ChoiceTable({ thing, made, choose, asked }: Readonly<Shown>) {
  const tint = (key: string) => thing.chosen === key && CHOSEN;
  return (
    <table className="nodrag w-full table-fixed border-collapse text-[12.5px]">
      <thead>
        <tr className={cn("border-b", LINE)}>
          <th className="w-[90px]" />
          {thing.options.map((option) => (
            <OptionHead
              key={option.key}
              option={option}
              thing={thing}
              made={made}
              choose={choose}
              asked={asked}
            />
          ))}
        </tr>
      </thead>
      <tbody>
        {(thing.points ?? []).map((point) => (
          <tr key={point.label} className={cn("border-t", LINE)}>
            <th
              scope="row"
              className="px-[9px] py-2 text-left align-top font-medium break-words text-muted-foreground"
            >
              {point.label}
            </th>
            {thing.options.map((option) => (
              <td
                key={option.key}
                className={cn(
                  "px-[9px] py-2 align-top leading-[1.4]",
                  COLUMN_LINE,
                  tint(option.key),
                )}
              >
                <span className="break-words">
                  {point.cells[option.key] ?? "—"}
                </span>
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// An option as a column's head: a click chooses it, as in the list.
function OptionHead({
  option,
  thing,
  made,
  choose,
  asked,
}: Shown & { option: Option }) {
  const chosen = thing.chosen === option.key;
  return (
    <th
      className={cn("p-0 align-top font-normal", COLUMN_LINE, chosen && CHOSEN)}
    >
      <button
        type="button"
        aria-pressed={chosen}
        className={cn(
          "grid min-h-[62px] w-full content-start gap-1 border border-transparent px-[9px] py-2 text-left font-semibold",
          !chosen && "hover:bg-[#f0f4ff]",
          suggestedFrame(thing.recommended === option.key, !!thing.chosen),
        )}
        onClick={() => {
          choose(option.key);
        }}
      >
        <span className="min-w-0 break-words">
          {chosen && (
            <Check aria-hidden className="mr-1 inline size-3.5 align-[-2px]" />
          )}
          {option.name}
          {thing.recommended === option.key && (
            <SuggestedBadge className="ml-1.5" />
          )}
        </span>
        {made.has(option.key) && <HasPrototype />}
      </button>
      {!asked && <Difference option={option} className="px-[9px] pb-1.5" />}
    </th>
  );
}

function Letter({
  option,
  chosen,
}: Readonly<{ option: Option; chosen: boolean }>) {
  return (
    <span
      className={cn(
        "grid size-5 flex-none place-items-center rounded-md text-[11px] font-semibold",
        chosen ? "bg-[#12a594] text-white" : "bg-card text-wash-foreground",
      )}
    >
      {chosen ? <Check aria-hidden className="size-3" /> : option.key}
    </span>
  );
}

function HasPrototype({ className }: Readonly<{ className?: string }>) {
  const t = useTranslation().t;
  return (
    <span
      className={cn("text-[11px] font-medium text-muted-foreground", className)}
    >
      {t("explore.kinds.prototype")}
    </span>
  );
}
