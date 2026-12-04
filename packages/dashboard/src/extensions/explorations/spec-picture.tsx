// A picture on the spec: Doodle's Mermaid diagram with its title, drawn in
// the app's look (board/diagram.ts), the same diagram GitHub draws in the
// issue; Open large shows it whole at its natural size (board/diagram-view.tsx).
// One that cannot be drawn shows its text.

import { Maximize2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";

import { useDiagram } from "./board/diagram";
import { naturalSize } from "./board/diagram-size";
import { DiagramView } from "./board/diagram-view";

type Picture = NonNullable<
  NonNullable<ExplorationPage["card"]>["pictures"]
>[number];

export function SpecPicture({ picture }: Readonly<{ picture: Picture }>) {
  const t = useTranslation().t;
  const { svg, problem } = useDiagram(picture.diagram);
  const natural = svg ? naturalSize(svg) : null;
  return (
    <figure className="grid gap-2 rounded-2xl border border-line-soft bg-card p-4">
      <figcaption className="flex items-center gap-2 text-[13px] font-semibold">
        <span className="mr-auto">{picture.title}</span>
        {svg && natural && (
          <DiagramView title={picture.title} svg={svg} natural={natural}>
            <button
              type="button"
              className="inline-flex flex-none items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              <Maximize2 aria-hidden className="size-3" />
              {t("explore.board.diagramOpen")}
            </button>
          </DiagramView>
        )}
      </figcaption>
      {svg && (
        <div
          role="img"
          aria-label={picture.title}
          className="grid place-items-center overflow-x-auto [&_svg]:h-auto [&_svg]:max-w-full"
          // Mermaid's strict mode cleans the picture (board/diagram.ts).
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      )}
      {!svg && !problem && (
        <div className="h-40 animate-pulse rounded-lg bg-ground" />
      )}
      {problem && (
        <>
          <p className="text-xs text-muted-foreground">
            {t("explore.card.pictureProblem")}
          </p>
          <pre className="rounded-md bg-ground p-2 text-xs whitespace-pre-wrap">
            {picture.diagram}
          </pre>
        </>
      )}
    </figure>
  );
}
