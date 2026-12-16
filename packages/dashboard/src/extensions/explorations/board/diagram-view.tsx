// A diagram opened large: the whole picture in a dialog over the page, at
// its natural size (the board's text size) and scrolled when bigger than
// the screen, with buttons to zoom out, in and to fit it whole.

import { Minus, Plus, Scan } from "lucide-react";
import { type ReactElement, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { fitting, type Size } from "./diagram-size";

const STEP = 1.25;
const LEAST_ZOOM = 0.2;
const MOST_ZOOM = 3;

export function DiagramView({
  title,
  svg,
  natural,
  children,
}: Readonly<{
  title: string;
  svg: string;
  natural: Size;
  // What opens it: the picture on the card, a button.
  children: ReactElement;
}>) {
  const [zoom, setZoom] = useState(1);
  const space = useRef<HTMLDivElement>(null);
  const by = (factor: number) => {
    setZoom((now) => Math.min(MOST_ZOOM, Math.max(LEAST_ZOOM, now * factor)));
  };
  const fit = () => {
    const box = space.current;
    if (box)
      setZoom(
        fitting(natural, {
          width: box.clientWidth - 32,
          height: box.clientHeight - 32,
        }),
      );
  };
  return (
    <Dialog
      onOpenChange={() => {
        setZoom(1);
      }}
    >
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="h-[90dvh] w-[94vw] max-w-[94vw] grid-rows-[auto_1fr] gap-2 p-3 sm:max-w-[94vw]">
        <div className="flex items-center gap-1 pr-8">
          <DialogTitle className="mr-auto text-[13.5px]">{title}</DialogTitle>
          <ZoomButtons zoom={zoom} by={by} fit={fit} />
        </div>
        <div
          ref={space}
          className="min-h-0 overflow-auto rounded-lg bg-ground p-4"
        >
          <div
            role="img"
            aria-label={title}
            className="mx-auto [&_svg]:block [&_svg]:h-full [&_svg]:w-full [&_svg]:max-w-none"
            style={{
              width: natural.width * zoom,
              height: natural.height * zoom,
            }}
            // Mermaid's strict mode cleans the picture (lib/diagram.ts).
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Zoom out, how much, zoom in, and fit it whole.
function ZoomButtons({
  zoom,
  by,
  fit,
}: Readonly<{
  zoom: number;
  by: (factor: number) => void;
  fit: () => void;
}>) {
  const t = useTranslation().t;
  return (
    <>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("explore.board.zoomOut")}
        onClick={() => {
          by(1 / STEP);
        }}
      >
        <Minus aria-hidden />
      </Button>
      <span className="w-11 text-center text-xs text-muted-foreground tabular-nums">
        {`${String(Math.round(zoom * 100))}%`}
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={t("explore.board.zoomIn")}
        onClick={() => {
          by(STEP);
        }}
      >
        <Plus aria-hidden />
      </Button>
      <Button variant="ring" size="pill-sm" onClick={fit}>
        <Scan aria-hidden />
        {t("explore.board.zoomFit")}
      </Button>
    </>
  );
}
