import { useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { GroupView } from "@/api/client";
import { get, messageOf, post } from "@/api/client";
import { ProblemBox } from "@/components/layout/problem-box";
import { Button } from "@/components/ui/button";
import { Topic } from "@/components/settings-card";
import {
  AGENTS,
  AgentSettingsList,
  type AgentId,
  type Provider,
} from "./ai-model-tiles";

type Catalog = { providers: Provider[]; agents: { id: AgentId }[] };

const LEGACY_MODEL: Record<AgentId, string> = {
  support: "FACTORY_CLAUDE_MODEL",
  explorer: "FACTORY_MAKER_MODEL",
  builder: "FACTORY_BUILDER_MODEL",
  tester: "FACTORY_CLAUDE_MODEL",
  releaser: "FACTORY_CLAUDE_MODEL",
  sorter: "FACTORY_CLAUDE_MODEL",
};
const LEGACY_DEFAULT: Partial<Record<AgentId, string>> = {
  explorer: "sonnet",
  builder: "sonnet",
};

export function AIModelsCard({ group }: Readonly<{ group: GroupView }>) {
  const { t } = useTranslation();
  const { values, savedValues, setSavedValues, saved, setSaved, update } =
    useAgentModelValues(group);
  const [problem, setProblem] = useState<string | null>(null);
  const catalog = useQuery({
    queryKey: ["ai-model-catalog"],
    queryFn: () => get<Catalog>("/api/ai/models"),
    retry: false,
    staleTime: 60_000,
  });
  const changed = Object.keys(savedValues).some(
    (key) => values[key] !== savedValues[key],
  );
  const save = async () => {
    setProblem(null);
    setSaved(false);
    const problem = await saveAgentModels(group.id, values);
    if (problem) {
      setProblem(problem);
      return;
    }
    setSavedValues(values);
    setSaved(true);
  };

  return (
    <Topic title={t("settings.tabs.models")} about={t("settings.models.about")}>
      <p className="text-[12.5px] text-muted-foreground">
        {t("settings.general")}
      </p>
      {catalog.isLoading && (
        <p className="text-sm text-muted-foreground">
          {t("settings.models.loading")}
        </p>
      )}
      {catalog.error && (
        <ProblemBox
          title={t("settings.form.notSaved")}
          text={messageOf(catalog.error)}
        />
      )}
      <AgentSettingsList
        providers={catalog.data?.providers ?? []}
        values={values}
        update={update}
      />
      {problem && (
        <ProblemBox title={t("settings.form.notSaved")} text={problem} />
      )}
      <div className="flex items-center gap-3">
        <Button size="sm" onClick={() => void save()} disabled={!changed}>
          <Check aria-hidden />
          {t("settings.form.save")}
        </Button>
        {saved && (
          <span className="text-[13px] text-success">
            {t("settings.form.saved")}
          </span>
        )}
      </div>
    </Topic>
  );
}

function useAgentModelValues(group: GroupView) {
  const valueOf = (key: string) =>
    group.fields.find((field) => field.key === key)?.value ?? "";
  const [values, setValues] = useState(() =>
    Object.fromEntries(
      AGENTS.flatMap((agent) => [
        [
          `FACTORY_AGENT_${agent.toUpperCase()}_PROVIDER`,
          valueOf(`FACTORY_AGENT_${agent.toUpperCase()}_PROVIDER`) || "claude",
        ],
        [
          `FACTORY_AGENT_${agent.toUpperCase()}_MODEL`,
          valueOf(`FACTORY_AGENT_${agent.toUpperCase()}_MODEL`) ||
            valueOf(LEGACY_MODEL[agent]) ||
            LEGACY_DEFAULT[agent] ||
            "",
        ],
      ]),
    ),
  );
  const [savedValues, setSavedValues] = useState(values);
  const [saved, setSaved] = useState(false);
  const update = (
    agent: AgentId,
    kind: "PROVIDER" | "MODEL",
    value: string,
  ) => {
    setValues((before) => ({
      ...before,
      [`FACTORY_AGENT_${agent.toUpperCase()}_${kind}`]: value,
    }));
    setSaved(false);
  };
  return {
    values,
    setValues,
    savedValues,
    setSavedValues,
    saved,
    setSaved,
    update,
  };
}

async function saveAgentModels(
  group: string,
  values: Record<string, string>,
): Promise<string | null> {
  try {
    const answer = await post<{ refused: Record<string, string> }>(
      "/api/settings",
      {
        group,
        values: {
          ...values,
          FACTORY_CLAUDE_MODEL: null,
          FACTORY_MAKER_MODEL: null,
          FACTORY_BUILDER_MODEL: null,
        },
      },
    );
    return Object.values(answer.refused).join(" ") || null;
  } catch (error) {
    return messageOf(error);
  }
}
