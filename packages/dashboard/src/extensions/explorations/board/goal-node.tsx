// The goal, beside the problem: what should be better, for whom and how
// they would notice, in the person's own words. Open (with Doodle's
// question about it) until the person agreed to it; they can write it
// themselves, which agrees to it, and Doodle hears it.

import type { NodeProps } from "@xyflow/react";
import { Pencil } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";

import { Frame, useBoardDo } from "./frame";
import type { ThingNode } from "./nodes";

export function GoalNode({ data }: NodeProps<ThingNode>) {
  const t = useTranslation().t;
  const goal = data.page.exploration.goal;
  const [editing, setEditing] = useState(false);
  const edit = (
    <button
      type="button"
      aria-label={t("explore.board.goalEdit")}
      title={t("explore.board.goalEdit")}
      className="nodrag grid size-5 place-items-center rounded-full text-faint hover:text-foreground"
      onClick={() => {
        setEditing(true);
      }}
    >
      <Pencil aria-hidden className="size-3" />
    </button>
  );
  return (
    <Frame data={data} tone="note" action={editing ? null : edit}>
      {editing ? (
        <GoalForm
          exploration={data.page.exploration.id}
          words={goal?.text ?? ""}
          done={() => {
            setEditing(false);
          }}
        />
      ) : (
        <GoalWords goal={goal} />
      )}
    </Frame>
  );
}

function GoalWords({
  goal,
}: Readonly<{ goal: ThingNode["data"]["page"]["exploration"]["goal"] }>) {
  const t = useTranslation().t;
  return (
    <>
      <div className="text-[13.5px] leading-[1.45]">
        {goal?.text ? (
          <Markdown text={goal.text} />
        ) : (
          <span className="text-muted-foreground">
            {t("explore.board.goalUnsaid")}
          </span>
        )}
      </div>
      {goal?.asked && !goal.agreed && (
        <div className="text-[12px] text-muted-foreground">
          {t("explore.board.goalAsked", { asked: goal.asked })}
        </div>
      )}
      <span
        className={
          goal?.agreed
            ? "w-fit rounded-full bg-[#e6f6f3] px-2 py-0.5 text-[11px] font-medium text-[#0d7a6d]"
            : "w-fit rounded-full bg-[#fdf1d8] px-2 py-0.5 text-[11px] font-medium text-[#8a5a12]"
        }
      >
        {goal?.agreed
          ? t("explore.board.goalAgreed")
          : t("explore.board.goalOpen")}
      </span>
    </>
  );
}

// The goal in the person's own words: saving it agrees to it.
function GoalForm({
  exploration,
  words,
  done,
}: Readonly<{ exploration: string; words: string; done: () => void }>) {
  const t = useTranslation().t;
  const act = useBoardDo(exploration);
  const [text, setText] = useState(words);
  return (
    <form
      className="nodrag grid gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!text.trim()) return;
        void act("goal", { text: text.trim() }).then(done);
      }}
    >
      <textarea
        aria-label={t("explore.board.goalLabel")}
        placeholder={t("explore.board.goalPlaceholder")}
        className="min-h-16 w-full resize-y rounded-md border border-line-soft bg-card p-2 text-[13px]"
        value={text}
        onChange={(event) => {
          setText(event.target.value);
        }}
      />
      <div className="flex justify-end gap-1.5">
        <Button type="button" size="sm" variant="ghost" onClick={done}>
          {t("explore.board.goalCancel")}
        </Button>
        <Button type="submit" size="sm" disabled={!text.trim()}>
          {t("explore.board.goalSave")}
        </Button>
      </div>
    </form>
  );
}
