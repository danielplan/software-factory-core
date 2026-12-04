// A diagram on the board, drawn from Mermaid (diagram.ts) at its natural
// size, so its words read at the board's own size: the card grows with the
// picture up to a most, and a bigger one shows its top left part with a
// line saying so (diagram-size.ts). A click on the picture, or Open large
// on the card's bar, opens it whole (diagram-view.tsx).

import type { NodeProps } from "@xyflow/react";
import { Maximize2 } from "lucide-react";
import { useTranslation } from "react-i18next";

import { useDiagram } from "./diagram";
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

// The picture on the card at its natural size, the part that fits; a
// click opens it large.
function OnCard({ title, svg, natural }: Drawn) {
  const t = useTranslation().t;
  const { shown, cut } = shownOnCard(natural);
  return (
    <DiagramView title={title} svg={svg} natural={natural}>
      <button
        type="button"
        aria-label={`${title}: ${t("explore.board.diagramOpen")}`}
        className="nodrag grid cursor-zoom-in justify-items-center gap-1.5 text-left"
      >
        <span
          className="block overflow-hidden"
          style={{ width: shown?.width, height: shown?.height }}
        >
          <span
            className="block [&_svg]:block [&_svg]:h-full [&_svg]:w-full [&_svg]:max-w-none"
            style={{ width: natural.width, height: natural.height }}
            // Mermaid's strict mode cleans the picture (diagram.ts).
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </span>
        {cut && (
          <span className="inline-flex items-center gap-1 justify-self-start rounded-full bg-wash px-2 py-0.5 text-[11.5px] font-medium text-wash-foreground">
            <Maximize2 aria-hidden className="size-3" />
            {t("explore.board.diagramPart")}
          </span>
        )}
      </button>
    </DiagramView>
  );
}
