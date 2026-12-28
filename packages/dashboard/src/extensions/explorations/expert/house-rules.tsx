// The team's house rules: what it decided should always hold, which the
// Expert follows before its own judgement. They are in Settings, where the
// team can say one in its own words or take it away (house-rules-card.tsx).

import { Pencil, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, messageOf, post } from "@/api/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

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
        {t("expert.rules.none")}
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
            {t(`expert.rules.by.${rule.by}`)}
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
        aria-label={t("expert.rules.change")}
        className="text-muted-foreground"
        onClick={() => {
          setEditing((now) => !now);
        }}
      >
        <Pencil className="size-3.5" />
      </Button>
      <Button
        size="icon"
        variant="ghost"
        aria-label={t("expert.rules.remove")}
        className="text-muted-foreground hover:text-destructive"
        onClick={() => {
          void act("remove");
        }}
      >
        <X className="size-3.5" />
      </Button>
    </li>
  );
}
