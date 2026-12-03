// The team's house rules: what it decided should always hold, which the
// Expert follows before its own rulebook. One is proposed from what the
// team kept with a reason: it shows in the chat, where the team says yes
// or no (ProposedRules). The confirmed ones are in Settings, where the team
// can say one in its own words or take it away (house-rules-card.tsx).

import { Pencil, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, messageOf, post } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { EXPERT } from "./expert-face";

type Rule = ExplorationPage["rules"][number];
type Act = (act: string, text?: string) => Promise<void>;

function useRuleAct(
  rule: Rule,
  done?: () => void,
): { act: Act; problem: string | null } {
  const [problem, setProblem] = useState<string | null>(null);
  const act: Act = (what, text) =>
    post("/api/kobble/explorations/house-rule", {
      rule: rule.id,
      act: what,
      ...(text ? { text } : {}),
    })
      .then(() => {
        setProblem(null);
        done?.();
      })
      .catch((error: unknown) => {
        setProblem(messageOf(error));
      });
  return { act, problem };
}

// A rule proposed, in the chat, until the team says yes or no.
export function ProposedRules({ rules }: Readonly<{ rules: Rule[] }>) {
  return rules
    .filter((rule) => rule.state === "proposed")
    .map((rule) => <Proposed key={rule.id} rule={rule} />);
}

// The confirmed rules, in Settings; `onChanged` reads them again.
export function HouseRulesList({
  rules,
  onChanged,
}: Readonly<{ rules: Rule[]; onChanged: () => void }>) {
  const t = useTranslation().t;
  const confirmed = rules.filter((rule) => rule.state === "confirmed");
  if (confirmed.length === 0)
    return (
      <p className="text-[13px] text-muted-foreground">
        {t("explore.expert.rules.none")}
      </p>
    );
  return (
    <ul className="grid gap-1">
      {confirmed.map((rule) => (
        <Confirmed key={rule.id} rule={rule} onChanged={onChanged} />
      ))}
    </ul>
  );
}

// A rule proposed: yes, it is a rule, or not right.
function Proposed({ rule }: Readonly<{ rule: Rule }>) {
  const t = useTranslation().t;
  const { act, problem } = useRuleAct(rule);
  return (
    <div className="mt-2 rounded-xl border border-border bg-card px-3 py-2.5 text-[13px]">
      <p
        className="text-[11.5px] font-semibold"
        style={{ color: EXPERT.color }}
      >
        {t("explore.expert.rules.proposes", {
          name: t(`explore.expert.rules.by.${rule.by}`),
        })}
      </p>
      <p className="mt-0.5 font-medium">{rule.text}</p>
      {rule.from.length > 0 && (
        <p className="text-[11.5px] text-muted-foreground">
          {t("explore.expert.rules.from", { count: rule.from.length })}
        </p>
      )}
      <div className="mt-2 flex gap-1.5">
        <Button size="sm" onClick={() => act("confirm")}>
          {t("explore.expert.rules.yes")}
        </Button>
        <Button size="sm" variant="outline" onClick={() => act("reject")}>
          {t("explore.expert.rules.no")}
        </Button>
      </div>
      {problem && (
        <p className="mt-1 text-[12px] text-destructive">{problem}</p>
      )}
    </div>
  );
}

function Confirmed({
  rule,
  onChanged,
}: Readonly<{ rule: Rule; onChanged: () => void }>) {
  const t = useTranslation().t;
  const { act, problem } = useRuleAct(rule, onChanged);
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
          <Input
            value={text}
            onChange={(event) => {
              setText(event.target.value);
            }}
            className="h-8 min-w-0 flex-1 text-[13px]"
          />
        </form>
      ) : (
        <p className="min-w-0 flex-1">
          {rule.text}{" "}
          <span className="text-[11.5px] text-muted-foreground">
            {t(`explore.expert.rules.by.${rule.by}`)}
          </span>
          {problem && (
            <span className="block text-[12px] text-destructive">
              {problem}
            </span>
          )}
        </p>
      )}
      <Button
        size="icon"
        variant="ghost"
        aria-label={t("explore.expert.rules.change")}
        className="size-7 text-muted-foreground"
        onClick={() => {
          setEditing((now) => !now);
        }}
      >
        <Pencil className="size-3.5" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        aria-label={t("explore.expert.rules.remove")}
        className="size-7 text-muted-foreground hover:text-destructive"
        onClick={() => {
          void act("remove");
        }}
      >
        <X className="size-3.5" />
      </Button>
    </li>
  );
}
