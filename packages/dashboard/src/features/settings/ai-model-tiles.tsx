import { Check, CircleAlert } from "lucide-react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";

export type AgentId =
  "support" | "explorer" | "builder" | "tester" | "releaser" | "sorter";
type ProviderId = "claude" | "codex";
export type Provider = {
  id: ProviderId;
  name: string;
  signedIn: boolean | null;
  models: {
    id: string;
    name: string;
    description: string;
    recommended: boolean;
  }[];
};
const PROVIDERS: ProviderId[] = ["claude", "codex"];
export const AGENTS: AgentId[] = [
  "support",
  "explorer",
  "builder",
  "tester",
  "releaser",
  "sorter",
];

type AgentSettingsProps = Readonly<{
  providers: Provider[];
  values: Record<string, string>;
  update: (agent: AgentId, kind: "PROVIDER" | "MODEL", value: string) => void;
}>;

export function AgentSettingsList(props: AgentSettingsProps) {
  return (
    <>
      {AGENTS.map((agent) => (
        <AgentSettings key={agent} agent={agent} {...props} />
      ))}
    </>
  );
}

function AgentSettings({
  agent,
  providers,
  values,
  update,
}: AgentSettingsProps & Readonly<{ agent: AgentId }>) {
  const { t } = useTranslation();
  const providerKey = `FACTORY_AGENT_${agent.toUpperCase()}_PROVIDER`;
  const modelKey = `FACTORY_AGENT_${agent.toUpperCase()}_MODEL`;
  const provider = (values[providerKey] ?? "claude") as ProviderId;
  const selectedProvider = providers.find((one) => one.id === provider);
  return (
    <section className="grid gap-3 border-t border-border/60 pt-4">
      <div>
        <h3 className="text-sm font-semibold">
          {t(`settings.models.agents.${agent}`)}
        </h3>
        <p className="text-[12.5px] text-muted-foreground">
          {t(`settings.models.roles.${agent}`)}
        </p>
      </div>
      <ProviderTiles
        agent={agent}
        providers={providers}
        provider={provider}
        update={update}
      />
      {selectedProvider && (
        <ModelTiles
          agent={agent}
          modelKey={modelKey}
          provider={selectedProvider}
          values={values}
          update={update}
        />
      )}
      {selectedProvider?.models.length === 0 && provider === "codex" && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <CircleAlert aria-hidden className="size-4" />
          {t("settings.models.noCodexModels")}
        </p>
      )}
    </section>
  );
}

function ProviderTiles({
  agent,
  providers,
  provider,
  update,
}: Pick<AgentSettingsProps, "update"> &
  Readonly<{
    agent: AgentId;
    providers: Provider[];
    provider: ProviderId;
  }>) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {PROVIDERS.map((id) => (
        <ProviderTile
          key={id}
          id={id}
          provider={provider}
          item={providers.find((one) => one.id === id)}
          onClick={() => {
            update(agent, "PROVIDER", id);
            if (provider !== id) update(agent, "MODEL", "default");
          }}
        />
      ))}
    </div>
  );
}

function ProviderTile({
  id,
  provider,
  item,
  onClick,
}: Readonly<{
  id: ProviderId;
  provider: ProviderId;
  item?: Provider;
  onClick: () => void;
}>) {
  const { t } = useTranslation();
  const selected = provider === id;
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`grid gap-1 rounded-xl border p-3 text-left transition-colors ${selected ? "border-primary bg-primary/5 ring-1 ring-primary/30" : "border-border hover:border-primary/50"}`}
    >
      <span className="flex items-center justify-between gap-2 text-sm font-medium">
        {t(`settings.models.providers.${id}`)}
        {selected && <Check aria-hidden className="size-4 text-primary" />}
      </span>
      <span className="text-xs text-muted-foreground">
        {signInStatus(id, item, t)}
      </span>
    </button>
  );
}

function signInStatus(
  id: ProviderId,
  item: Provider | undefined,
  t: TFunction,
) {
  if (item?.signedIn === true) return t("settings.models.signedIn");
  if (item?.signedIn === false)
    return t("settings.models.signIn", {
      command: id === "codex" ? "codex login" : "claude auth login",
    });
  return t("settings.models.signInUnknown");
}

function ModelTiles({
  agent,
  modelKey,
  provider,
  values,
  update,
}: Readonly<{
  agent: AgentId;
  modelKey: string;
  provider: Provider;
  values: Record<string, string>;
  update: AgentSettingsProps["update"];
}>) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      <ModelTile
        id=""
        name={t("settings.models.defaultModel")}
        description={t("settings.models.defaultDescription")}
        selected={!values[modelKey] || values[modelKey] === "default"}
        onClick={() => {
          update(agent, "MODEL", "default");
        }}
      />
      {provider.models.map((model) => (
        <ModelTile
          key={model.id}
          id={model.id}
          name={model.name}
          description={model.description || t("settings.models.available")}
          recommended={model.recommended}
          selected={values[modelKey] === model.id}
          onClick={() => {
            update(agent, "MODEL", model.id);
          }}
        />
      ))}
    </div>
  );
}

function ModelTile({
  id,
  name,
  description,
  selected,
  recommended = false,
  onClick,
}: Readonly<{
  id: string;
  name: string;
  description: string;
  selected: boolean;
  recommended?: boolean;
  onClick: () => void;
}>) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      data-model={id || "default"}
      aria-pressed={selected}
      onClick={onClick}
      className={`min-h-20 rounded-xl border p-3 text-left transition-colors ${selected ? "border-primary bg-primary/5 ring-1 ring-primary/30" : "border-border hover:border-primary/50"}`}
    >
      <span className="flex items-center justify-between gap-2 text-sm font-medium">
        {name}
        {selected && <Check aria-hidden className="size-4 text-primary" />}
      </span>
      <span className="mt-1 block text-xs text-muted-foreground">
        {description}
      </span>
      {recommended && (
        <span className="mt-2 inline-block text-[10px] font-medium text-primary">
          {t("settings.models.recommended")}
        </span>
      )}
    </button>
  );
}
