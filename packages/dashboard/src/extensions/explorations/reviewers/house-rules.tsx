// The team's house rules: what it decided should always hold, which the
// reviewers follow before their own rulebook. A reviewer proposes one from
// what the team fixed and kept; the team says yes or no, and can say a
// confirmed one in its own words or take it away.

import { Pencil, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, messageOf, post } from "@/api/client";
import { Button } from "@/components/ui/button";

import { SEATS } from "./who";

type Rule = ExplorationPage["rules"][number];
type Act = (act: string, text?: string) => Promise<void>;

function useRuleAct(rule: Rule): { act: Act; problem: string | null } {
  const [problem, setProblem] = useState<string | null>(null);
  const act: Act = (what, text) =>
    post("/api/kobble/explorations/house-rule", {
      rule: rule.id,
      act: what,
      ...(text ? { text } : {}),
    })
      .then(() => {
        setProblem(null);
      })
      .catch((error: unknown) => {
        setProblem(messageOf(error));
      });
  return { act, problem };
}

export function HouseRulesList({ rules }: Readonly<{ rules: Rule[] }>) {
  const t = useTranslation().t;
  const proposed = rules.filter((rule) => rule.state === "proposed");
  const confirmed = rules.filter((rule) => rule.state === "confirmed");
  return (
    <section className="mt-4 rounded-2xl border border-dashed border-border bg-surface px-3.5 py-3">
      <h3 className="text-[13.5px] font-semibold">
        {t("explore.reviewers.rules.title")}
      </h3>
      <p className="text-[12px] text-muted-foreground">
        {t("explore.reviewers.rules.about")}
      </p>
      {proposed.map((rule) => (
        <Proposed key={rule.id} rule={rule} />
      ))}
      {confirmed.length === 0 && proposed.length === 0 && (
        <p className="mt-2 text-[12.5px] text-muted-foreground">
          {t("explore.reviewers.rules.none")}
        </p>
      )}
      {confirmed.length > 0 && (
        <ul className="mt-1.5">
          {confirmed.map((rule) => (
            <Confirmed key={rule.id} rule={rule} />
          ))}
        </ul>
      )}
    </section>
  );
}

// A rule a reviewer proposes: yes, it is a rule, or not right.
function Proposed({ rule }: Readonly<{ rule: Rule }>) {
  const t = useTranslation().t;
  const { act, problem } = useRuleAct(rule);
  const who = rule.by === "all" ? null : SEATS[rule.by];
  return (
    <div className="mt-2 rounded-xl border border-border bg-card px-3 py-2.5 text-[13px]">
      <p
        className="text-[11.5px] font-semibold"
        style={who ? { color: who.color } : undefined}
      >
        {t("explore.reviewers.rules.proposes", {
          name: t(`explore.reviewers.rules.by.${rule.by}`),
        })}
      </p>
      <p className="mt-0.5 font-medium">{rule.text}</p>
      {rule.from.length > 0 && (
        <p className="text-[11.5px] text-muted-foreground">
          {t("explore.reviewers.rules.from", { count: rule.from.length })}
        </p>
      )}
      <div className="mt-2 flex gap-1.5">
        <Button size="sm" onClick={() => act("confirm")}>
          {t("explore.reviewers.rules.yes")}
        </Button>
        <Button size="sm" variant="outline" onClick={() => act("reject")}>
          {t("explore.reviewers.rules.no")}
        </Button>
      </div>
      {problem && (
        <p className="mt-1 text-[12px] text-destructive">{problem}</p>
      )}
    </div>
  );
}

function Confirmed({ rule }: Readonly<{ rule: Rule }>) {
  const t = useTranslation().t;
  const { act, problem } = useRuleAct(rule);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(rule.text);
  return (
    <li className="flex items-start gap-2 py-1 text-[13px]">
      {editing ? (
        <form
          className="flex flex-1 gap-1.5"
          onSubmit={(event) => {
            event.preventDefault();
            void act("change", text).then(() => {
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
          {rule.text}{" "}
          <span className="text-[11.5px] text-muted-foreground">
            {t(`explore.reviewers.rules.by.${rule.by}`)}
          </span>
          {problem && (
            <span className="block text-[12px] text-destructive">
              {problem}
            </span>
          )}
        </p>
      )}
      <button
        type="button"
        aria-label={t("explore.reviewers.rules.change")}
        className="text-muted-foreground hover:text-foreground"
        onClick={() => {
          setEditing((now) => !now);
        }}
      >
        <Pencil className="size-3.5" />
      </button>
      <button
        type="button"
        aria-label={t("explore.reviewers.rules.remove")}
        className="text-muted-foreground hover:text-destructive"
        onClick={() => {
          void act("remove");
        }}
      >
        <X className="size-3.5" />
      </button>
    </li>
  );
}
