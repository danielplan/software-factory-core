// What tells a stuck card's kind at a glance: a short coloured chip, an icon
// in the same colour, and a coloured stripe down the card's left edge. A
// Paused card is neutral grey (it did not fail), and only a card that really
// gave up is red. Below the title, the lines the builder's finish gave:
// what is finished, or done and missing, or that Kobble already knows.

import {
  CircleX,
  MessageCircleQuestion,
  Pause,
  Play,
  RotateCcw,
  Send,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import { Markdown } from "@/components/markdown";
import { reported, type Stuck, type StuckKind } from "@/lib/stuck-view";

export const KIND = {
  "needs-you": {
    colour: "#2f6fdb",
    Icon: MessageCircleQuestion,
    chip: "builder.kind.needsYou",
    move: "builder.stuck.moveNeedsYou",
    button: "builder.stuck.send",
    ButtonIcon: Send,
    hint: "builder.stuck.placeholder",
  },
  // A question with no ready answers: the owner writes one.
  "needs-answer": {
    colour: "#2f6fdb",
    Icon: MessageCircleQuestion,
    chip: "builder.kind.needsAnswer",
    move: "builder.stuck.moveAnswer",
    button: "builder.stuck.send",
    ButtonIcon: Send,
    hint: "builder.stuck.placeholder",
  },
  "factory-problem": {
    colour: "#c27a0e",
    Icon: TriangleAlert,
    chip: "builder.kind.factoryProblem",
    move: "builder.stuck.moveFactoryProblem",
    button: "builder.stuck.retry",
    ButtonIcon: RotateCcw,
    hint: null,
  },
  "gave-up": {
    colour: "#d9534f",
    Icon: CircleX,
    chip: "builder.kind.gaveUp",
    move: "builder.stuck.moveGaveUp",
    button: "builder.stuck.send",
    ButtonIcon: Send,
    hint: "builder.stuck.hintExample",
  },
  paused: {
    colour: "#6b7280",
    Icon: Pause,
    chip: "builder.kind.paused",
    move: "builder.stuck.movePaused",
    button: "builder.stuck.continue",
    ButtonIcon: Play,
    hint: "builder.stuck.hintIfAny",
  },
} as const satisfies Record<
  StuckKind,
  {
    colour: string;
    Icon: LucideIcon;
    chip: string;
    move: string;
    button: string;
    ButtonIcon: LucideIcon;
    hint: string | null;
  }
>;

// The kind's short label, with its icon: each chip means one situation only.
export function KindChip({ kind }: Readonly<{ kind: StuckKind }>) {
  const t = useTranslation().t;
  const { colour, Icon, chip } = KIND[kind];
  return (
    <span
      data-kind={kind}
      className="inline-flex items-center gap-1 rounded-full px-2 py-px text-[11px] font-semibold"
      style={{
        color: colour,
        backgroundColor: `color-mix(in srgb, ${colour} 12%, transparent)`,
      }}
    >
      <Icon aria-hidden className="size-3" />
      {t(chip)}
    </span>
  );
}

function Line({ label, text }: Readonly<{ label: string; text: string }>) {
  return (
    <p className="text-xs leading-snug text-muted-foreground">
      <span className="font-medium text-foreground">{label}</span>{" "}
      <Markdown text={text} inline />
    </p>
  );
}

// What the finish adds to the one-line reason, by kind.
export function FinishLines({
  one,
  kind,
}: Readonly<{ one: Stuck; kind: StuckKind }>) {
  const t = useTranslation().t;
  const { finish } = one;
  if (kind === "factory-problem")
    return (
      <>
        {finish?.result === "factory_problem" && (
          <Line label={t("builder.stuck.tried")} text={finish.tried} />
        )}
        {reported(one) && (
          <p className="text-xs leading-snug">{t("builder.stuck.reported")}</p>
        )}
      </>
    );
  if (finish?.result === "needs_you")
    return (
      <>
        <Line label={t("builder.stuck.whyCannot")} text={finish.why} />
        <Line label={t("builder.stuck.finished")} text={finish.finished} />
      </>
    );
  if (finish?.result === "gave_up")
    return (
      <>
        <Line label={t("builder.stuck.done")} text={finish.done} />
        <Line label={t("builder.stuck.missing")} text={finish.missing} />
      </>
    );
  if (finish?.result === "continue")
    return (
      <>
        <Line label={t("builder.stuck.done")} text={finish.done} />
        {kind === "gave-up" && (
          <Line label={t("builder.stuck.missing")} text={finish.next} />
        )}
      </>
    );
  return null;
}
