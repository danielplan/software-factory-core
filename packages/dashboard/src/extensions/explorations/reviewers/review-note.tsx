// One note of a look: where, what could happen, and what to do instead;
// the team fixes it (Doodle takes it up), keeps it as it is (saying why, if
// they like) or asks Why? (the longer reasoning and where it came from).

import { useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { type Review, SEATS } from "./who";

type Note = Review["notes"][number];
type Act = (what: "fix" | "keep" | "open", because?: string) => Promise<void>;

export function ReviewNote({
  exploration,
  review,
  note,
  about,
  area,
  also = [],
  number,
}: Readonly<{
  exploration: string;
  review: Review;
  note: Note;
  // The thing on the board it is about, in a few words.
  about: string | null;
  // In a panel look: the expert it comes from, the other experts who said
  // the same, and its place in the short list.
  area?: string;
  also?: string[];
  number?: number;
}>) {
  const t = useTranslation().t;
  const [why, setWhy] = useState(false);
  const [keeping, setKeeping] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const act: Act = (what, because = "") =>
    post("/api/kobble/explorations/review/note", {
      id: exploration,
      review: review.id,
      n: note.n,
      act: what,
      ...(because.trim() ? { reason: because.trim() } : {}),
    })
      .then(() => {
        setKeeping(false);
      })
      .catch((error: unknown) => {
        setProblem(messageOf(error));
      });
  const open = note.state === "open";
  return (
    <li
      className={cn(
        "flex gap-2.5 border-t border-border py-2.5",
        !open && "opacity-70",
      )}
    >
      <Dot n={number ?? note.n} color={SEATS[review.by].color} />
      <div className="min-w-0 flex-1 text-[13px] leading-snug">
        <Area area={area} also={also} color={SEATS[review.by].color} />
        <Where about={about} where={note.where} />
        <p className="mt-0.5 font-medium">{note.what}</p>
        {note.suggestion && <p className="mt-0.5">{note.suggestion}</p>}
        <Undo note={note} />
        {!open && (
          <p className="mt-1 text-[12px] text-muted-foreground">
            {t(`explore.reviewers.state.${note.state}`)}
            {note.reason ? ` · ${note.reason}` : ""}
          </p>
        )}
        {why && <Why note={note} />}
        {keeping && <KeepForm act={act} />}
        <Buttons
          open={open}
          keeping={keeping}
          act={act}
          onKeep={() => {
            setKeeping(true);
          }}
          onWhy={() => {
            setWhy((now) => !now);
          }}
        />
        {problem && (
          <p className="mt-1 text-[12px] text-destructive">{problem}</p>
        )}
      </div>
    </li>
  );
}

// The note's number, in its expert's colour.
function Dot({ n, color }: Readonly<{ n: number; color: string }>) {
  return (
    <span
      className="mt-0.5 grid size-5 flex-none place-items-center rounded-full text-[11px] font-bold text-white"
      style={{ background: color }}
    >
      {n}
    </span>
  );
}

// What it is about on the board, and where.
function Where({
  about,
  where,
}: Readonly<{ about: string | null; where: string }>) {
  return (
    <p className="text-[11.5px] text-muted-foreground">
      {[about, where].filter(Boolean).join(" · ")}
    </p>
  );
}

// In a panel look: the expert a note comes from, and who said the same.
function Area({
  area,
  also,
  color,
}: Readonly<{ area: string | undefined; also: string[]; color: string }>) {
  const t = useTranslation().t;
  if (!area) return null;
  const same =
    also.length > 0
      ? ` · ${t("explore.reviewers.panel.also", { who: also.join(", ") })}`
      : "";
  return (
    <p className="text-[11.5px] font-semibold" style={{ color }}>
      {area}
      {same}
    </p>
  );
}

// The tech expert's: hard or easy to change later, and when the team's way
// is fine as it is.
function Undo({ note }: Readonly<{ note: Note }>) {
  const t = useTranslation().t;
  if (!note.undo && !note.fineIf) return null;
  return (
    <p className="mt-1 flex flex-wrap items-center gap-1.5 text-[12px] text-muted-foreground">
      {note.undo && (
        <span
          className={cn(
            "rounded-full px-2 py-px font-medium",
            note.undo === "hard"
              ? "bg-[#c2410c]/10 text-[#c2410c]"
              : "bg-surface",
          )}
        >
          {t(`explore.reviewers.undo.${note.undo}`)}
        </span>
      )}
      {note.fineIf && t("explore.reviewers.fineIf", { when: note.fineIf })}
    </p>
  );
}

// The longer reasoning, and where its knowledge came from.
function Why({ note }: Readonly<{ note: Note }>) {
  const t = useTranslation().t;
  return (
    <div className="mt-1.5 rounded-lg bg-surface px-2.5 py-2 text-[12.5px]">
      {note.why && <p>{note.why}</p>}
      <p className="mt-1 text-muted-foreground">
        {t(`explore.reviewers.source.${note.sourceKind}`)}
        {note.source ? ` · ${note.source}` : ""}
      </p>
    </div>
  );
}

// Keeping it as it is, with why if they like: the reviewers learn from it.
function KeepForm({ act }: Readonly<{ act: Act }>) {
  const t = useTranslation().t;
  const [reason, setReason] = useState("");
  return (
    <form
      className="mt-2 flex gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        void act("keep", reason);
      }}
    >
      <input
        value={reason}
        onChange={(event) => {
          setReason(event.target.value);
        }}
        placeholder={t("explore.reviewers.whyKeep")}
        className="min-w-0 flex-1 rounded-lg border border-border px-2 py-1 text-[12.5px] outline-none focus:border-ring"
      />
      <Button size="sm" onClick={() => act("keep", reason)}>
        {t("explore.reviewers.keep")}
      </Button>
    </form>
  );
}

function Buttons({
  open,
  keeping,
  act,
  onKeep,
  onWhy,
}: Readonly<{
  open: boolean;
  keeping: boolean;
  act: Act;
  onKeep: () => void;
  onWhy: () => void;
}>) {
  const t = useTranslation().t;
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {open ? (
        <>
          <Button size="sm" onClick={() => act("fix")}>
            {t("explore.reviewers.fix")}
          </Button>
          {!keeping && (
            <Button size="sm" variant="outline" onClick={onKeep}>
              {t("explore.reviewers.keep")}
            </Button>
          )}
        </>
      ) : (
        <Button size="sm" variant="ghost" onClick={() => act("open")}>
          {t("explore.reviewers.openAgain")}
        </Button>
      )}
      <Button size="sm" variant="ghost" onClick={onWhy}>
        {t("explore.reviewers.why")}
      </Button>
    </div>
  );
}
