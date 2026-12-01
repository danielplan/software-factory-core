// What the reviewers learned about the team, from what it fixed and kept:
// a few lines the next look starts from. The team changes a line in its own
// words or takes it away.

import { Pencil, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, post } from "@/api/client";

type Line = ExplorationPage["learned"][number];

export function LearnedLines({ lines }: Readonly<{ lines: Line[] }>) {
  const t = useTranslation().t;
  return (
    <section className="mt-4 rounded-2xl border border-dashed border-border bg-surface px-3.5 py-3">
      <h3 className="text-[13.5px] font-semibold">
        {t("explore.reviewers.learned")}
      </h3>
      <p className="text-[12px] text-muted-foreground">
        {t("explore.reviewers.learnedAbout")}
      </p>
      {lines.length === 0 ? (
        <p className="mt-2 text-[12.5px] text-muted-foreground">
          {t("explore.reviewers.learnedNone")}
        </p>
      ) : (
        <ul className="mt-1.5">
          {lines.map((line) => (
            <LearnedLine key={line.id} line={line} />
          ))}
        </ul>
      )}
    </section>
  );
}

function LearnedLine({ line }: Readonly<{ line: Line }>) {
  const t = useTranslation().t;
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(line.text);
  const save = (body: object) =>
    post("/api/kobble/explorations/learned", { line: line.id, ...body });
  return (
    <li className="group flex items-start gap-2 py-1 text-[13px]">
      {editing ? (
        <form
          className="flex flex-1 gap-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            void save({ text }).then(() => {
              setEditing(false);
            });
          }}
        >
          <input
            value={text}
            onChange={(event) => {
              setText(event.target.value);
            }}
            className="min-w-0 flex-1 rounded-lg border border-border bg-card px-2 py-1 text-[12.5px]"
          />
        </form>
      ) : (
        <p className="min-w-0 flex-1">
          {line.text}{" "}
          <span className="text-[11.5px] text-muted-foreground">
            {line.from}
          </span>
        </p>
      )}
      <button
        type="button"
        aria-label={t("explore.reviewers.changeLine")}
        className="text-muted-foreground hover:text-foreground"
        onClick={() => {
          setEditing((now) => !now);
        }}
      >
        <Pencil className="size-3.5" />
      </button>
      <button
        type="button"
        aria-label={t("explore.reviewers.removeLine")}
        className="text-muted-foreground hover:text-destructive"
        onClick={() => {
          void save({});
        }}
      >
        <X className="size-3.5" />
      </button>
    </li>
  );
}
