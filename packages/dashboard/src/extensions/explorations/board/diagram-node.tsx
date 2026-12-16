// A diagram on the board, drawn from Mermaid (lib/diagram.ts), always whole: at
// its natural size when it fits, so its words read at the board's own size,
// the card growing with it up to a most; a bigger one shrunk to fit, its
// words never below 9 pixels (diagram-size.ts). A click on the picture, or
// Open large on the card's bar, opens it large to read (diagram-view.tsx).

import type { NodeProps } from "@xyflow/react";
import { Maximize2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useDiagram } from "@/lib/diagram";
import { naturalSize, type Size, shownOnCard } from "./diagram-size";
import { DiagramView } from "./diagram-view";
import { Frame } from "./frame";
import type { ThingNode } from "./nodes";

export function DiagramNode({ data }: NodeProps<ThingNode>) {
  const { thing } = data;
  const text = thing.kind === "diagram" ? thing.diagram : "";
  const { svg, problem } = useDiagram(text);
  if (thing.kind !== "diagram") return null;
  const natural = svg ? naturalSize(svg) : null;
  const drawn = svg && natural ? { svg, natural } : null;
  return (
    <Frame
      data={data}
      title={thing.title}
      width={shownOnCard(natural).card}
      action={drawn && <OpenLarge title={thing.title} {...drawn} />}
    >
      {drawn && <OnCard title={thing.title} {...drawn} />}
      {!svg && !problem && (
        <div className="h-32 animate-pulse rounded-lg bg-ground" />
      )}
      {problem && (
        <pre className="nodrag rounded-md bg-ground p-2 text-xs whitespace-pre-wrap">
          {text}
        </pre>
      )}
    </Frame>
  );
}

type Drawn = Readonly<{ title: string; svg: string; natural: Size }>;

// On the card's bar: open it large.
function OpenLarge({ title, svg, natural }: Drawn) {
  const t = useTranslation().t;
  const open = t("explore.board.diagramOpen");
  return (
    <DiagramView title={title} svg={svg} natural={natural}>
      <button
        type="button"
        aria-label={open}
        title={open}
        className="nodrag grid size-5 place-items-center rounded-full text-faint hover:text-foreground"
      >
        <Maximize2 aria-hidden className="size-3.5" />
      </button>
    </DiagramView>
  );
}

// The whole picture on the card, at its natural size or shrunk to fit; a
// click opens it large.
function OnCard({ title, svg, natural }: Drawn) {
  const t = useTranslation().t;
  const { shown } = shownOnCard(natural);
  return (
    <DiagramView title={title} svg={svg} natural={natural}>
      <button
        type="button"
        aria-label={`${title}: ${t("explore.board.diagramOpen")}`}
        className="nodrag grid cursor-zoom-in justify-items-center text-left"
      >
        <span
          className="block [&_svg]:block [&_svg]:h-full [&_svg]:w-full [&_svg]:max-w-none"
          style={{ width: shown?.width, height: shown?.height }}
          // Mermaid's strict mode cleans the picture (lib/diagram.ts).
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </button>
    </DiagramView>
  );
}
