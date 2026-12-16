// What a card's text shows besides words (the Markdown piece's `pictures`):
// a picture, with a few words where it cannot be found, and a Mermaid diagram
// drawn instead of its code, in the app's look (lib/diagram.ts).

import { type ReactNode, isValidElement, useState } from "react";
import { useTranslation } from "react-i18next";

import { inProject } from "@/api/project";
import { useDiagram } from "@/lib/diagram";
import { cardPictureSrc, mermaidOf } from "@/lib/card-picture";

function CardPicture({ src, alt }: Readonly<{ src?: string; alt?: string }>) {
  const t = useTranslation().t;
  const [lost, setLost] = useState(false);
  const address = src ? cardPictureSrc(src) : null;
  if (!address || lost)
    return (
      <span className="block rounded-lg bg-ground px-3 py-2 text-xs text-muted-foreground">
        {t("words.pictureMissing")}
      </span>
    );
  return (
    <img
      src={inProject(address)}
      alt={alt ?? ""}
      loading="lazy"
      onError={() => {
        setLost(true);
      }}
      className="block h-auto max-w-full rounded-lg border border-line-soft"
    />
  );
}

function CardDiagram({ text }: Readonly<{ text: string }>) {
  const t = useTranslation().t;
  const { svg, problem } = useDiagram(text);
  if (problem)
    return (
      <>
        <span className="block text-xs text-muted-foreground">
          {t("words.diagramProblem")}
        </span>
        <pre className="overflow-x-auto rounded-lg bg-surface-2 p-3 text-[0.92em]">
          {text}
        </pre>
      </>
    );
  if (!svg)
    return <span className="block h-24 animate-pulse rounded-lg bg-ground" />;
  return (
    <div
      role="img"
      aria-label={t("words.diagram")}
      className="grid place-items-center overflow-x-auto rounded-lg bg-ground p-3 [&_svg]:h-auto [&_svg]:max-w-full"
      // Mermaid's strict mode cleans the picture (lib/diagram.ts).
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}

// The diagram a code block holds, when it is one in Mermaid.
export function diagramIn(block: ReactNode): ReactNode | null {
  if (!isValidElement<{ className?: string; children?: unknown }>(block))
    return null;
  const { className, children } = block.props;
  const text =
    typeof children === "string" ? mermaidOf(className, children) : null;
  return text === null ? null : <CardDiagram text={text} />;
}

export { CardPicture };
