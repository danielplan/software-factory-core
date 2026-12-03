// The team's house rules in Settings › AI models: the rules the Expert
// follows before its own rulebook, each one to say in other words or take
// away. New ones are proposed in an exploration's chat.

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { type ExplorationPage, get, messageOf } from "@/api/client";
import { Topic } from "@/components/settings-card";

import { HouseRulesList } from "./house-rules";

type Rules = { rules: ExplorationPage["rules"] };

export function HouseRulesCard() {
  const t = useTranslation().t;
  const [rules, setRules] = useState<Rules["rules"] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const read = () => {
    get<Rules>("/api/kobble/explorations/house-rules").then(
      (answer) => {
        setRules(answer.rules);
        setProblem(null);
      },
      (error: unknown) => {
        setProblem(messageOf(error));
      },
    );
  };
  useEffect(read, []);
  return (
    <Topic
      title={t("explore.expert.rules.title")}
      about={t("explore.expert.rules.about")}
    >
      {problem && <p className="text-[13px] text-destructive">{problem}</p>}
      {rules && <HouseRulesList rules={rules} onChanged={read} />}
    </Topic>
  );
}
