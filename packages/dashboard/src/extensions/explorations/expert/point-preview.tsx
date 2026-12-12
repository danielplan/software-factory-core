// A small preview of what the Expert would change, when the change is
// visual: a diagram, drawn with the board's own renderer (board/diagram.ts),
// small and whole.

import { useDiagram } from "../board/diagram";
import type { Point } from "./expert-face";

export function Preview({
  preview,
}: Readonly<{ preview: NonNullable<Point["preview"]> }>) {
  const { svg } = useDiagram(preview.diagram);
  if (!svg) return null;
  return (
    <figure className="grid gap-1 rounded-lg bg-card/80 px-2.5 py-2">
      <div
        role="img"
        aria-label={preview.title}
        className="max-h-32 overflow-hidden [&_svg]:mx-auto [&_svg]:block [&_svg]:max-h-32 [&_svg]:w-auto [&_svg]:max-w-full"
        // Mermaid's strict mode cleans the picture (board/diagram.ts).
        dangerouslySetInnerHTML={{ __html: svg }}
      />
      <figcaption className="text-[11px] text-muted-foreground">
        {preview.title}
      </figcaption>
    </figure>
  );
}
