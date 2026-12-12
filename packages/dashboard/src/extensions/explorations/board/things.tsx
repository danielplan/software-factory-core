// The things on the board, drawn in their frame (frame.tsx): the idea (the
// team's own words: its title and a line, with its personas), what we heard (its signals with their
// persona's face), a note (a sticky), a choice (the question and its options: click
// one to pick it; choice-node.tsx), a concept explained in a few lines and
// a picture a person put there. A diagram is drawn in diagram-node.tsx.

import { Handle, type NodeProps, Position } from "@xyflow/react";
import { useTranslation } from "react-i18next";

import { PersonaFace } from "@/components/kobold-face";
import { Markdown } from "@/components/markdown";
import { cn } from "@/lib/utils";

import { ExpertLabel } from "./expert-label";
import { Frame } from "./frame";
import type { ThingNode } from "./nodes";
import { Sticky } from "./sticky";

export function IdeaNode({ data }: NodeProps<ThingNode>) {
  const t = useTranslation().t;
  const { exploration, personas } = data.page;
  return (
    <Frame data={data} tone="note">
      <div className="grid gap-1 text-[13.5px] leading-[1.45]">
        <span className="font-semibold">{exploration.title}</span>
        <Markdown text={exploration.idea || t("explore.board.ideaHere")} />
      </div>
      {personas.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {personas.map((one) => (
            <span
              key={one.id}
              className="inline-flex h-6 items-center gap-1.5 rounded-full bg-card pr-2.5 pl-1 text-xs font-medium shadow-[inset_0_0_0_1px_var(--line-soft)]"
            >
              <PersonaFace face={one.face} size={18} />
              {one.name}
            </span>
          ))}
        </div>
      )}
    </Frame>
  );
}

export function HeardNode({ data }: NodeProps<ThingNode>) {
  return (
    <Frame data={data}>
      {data.page.heard.map((signal) => (
        <div
          key={signal.id}
          className="flex gap-2 border-t border-border-soft pt-1.5 text-[12.5px] first-of-type:border-t-0 first-of-type:pt-0"
        >
          {signal.personaFace && (
            <PersonaFace face={signal.personaFace} size={18} />
          )}
          <span className="flex-1">
            <Markdown text={signal.text} inline />
          </span>
        </div>
      ))}
    </Frame>
  );
}

// Doodle's note: a yellow sticky with a few words.
export function NoteNode({ data }: NodeProps<ThingNode>) {
  const t = useTranslation().t;
  const { thing, pointed, attached, placed } = data;
  if (thing.kind !== "note") return null;
  return (
    <Sticky
      tone="doodle"
      label={t("explore.kinds.note")}
      className={cn(
        pointed && "ring-4 ring-blue/40",
        attached && "ring-2 ring-blue ring-offset-2",
        !placed && "opacity-0",
      )}
    >
      <Handle type="target" position={Position.Left} className="opacity-0" />
      <Markdown text={thing.text} inline />
      <ExpertLabel data={data} />
      <Handle type="source" position={Position.Right} className="opacity-0" />
    </Sticky>
  );
}

// A concept the team may not know, explained the first time it comes up:
// what it does, and what it means here.
export function ConceptNode({ data }: NodeProps<ThingNode>) {
  const t = useTranslation().t;
  const { thing } = data;
  if (thing.kind !== "concept") return null;
  return (
    <Frame data={data} title={thing.title}>
      <div className="text-[13px] leading-[1.45]">
        <Markdown text={thing.what} inline />
      </div>
      <div className="border-t border-border-soft pt-1.5 text-[12.5px] leading-[1.45]">
        <span className="font-medium">{t("explore.board.conceptHere")} </span>
        <Markdown text={thing.here} inline />
      </div>
    </Frame>
  );
}

export function PictureNode({ data }: NodeProps<ThingNode>) {
  const { thing, page } = data;
  if (thing.kind !== "picture") return null;
  const address = `/api/kobble/explorations/picture?id=${encodeURIComponent(page.exploration.id)}&name=${encodeURIComponent(thing.image)}`;
  return (
    <Frame data={data} title={thing.title}>
      <img
        src={address}
        alt={thing.title}
        className="nodrag max-h-[360px] w-full rounded-lg object-contain shadow-[0_0_0_1px_var(--line-soft)]"
      />
    </Frame>
  );
}
