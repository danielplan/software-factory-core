// An agent's name in the talk: a tap opens its panel.

import { use } from "react";

import { type Agent, OpenAgent } from "./open-agent.ts";

export function AgentName({
  agent,
  className,
  style,
  children,
}: Readonly<{
  agent: Agent;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}>) {
  const open = use(OpenAgent);
  if (!open)
    return (
      <span className={className} style={style}>
        {children}
      </span>
    );
  return (
    <button
      type="button"
      className={`w-fit cursor-pointer text-left hover:underline ${className ?? ""}`}
      style={style}
      onClick={() => {
        open(agent);
      }}
    >
      {children}
    </button>
  );
}
