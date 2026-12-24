// An interactive sketch on the board (decision 0110): its own script runs in
// a frame kept apart from everything (core/interactive-sketch.ts), and only
// messages come back. Nothing is sent while it is tried; Send under it gives
// the answer, and the sketch keeps what was sent. One whose script fails or
// never ends is stopped: its last picture stays, and the answer is given in
// words.

import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { HTML_FRAME_WIDTH } from "../../../../../core/src/kobble/drawing-document.ts";
import {
  interactiveDocument,
  SKETCH_SANDBOX,
} from "../../../../../core/src/kobble/interactive-sketch.ts";
import { HtmlDrawing } from "./drawing-html";
import { type SketchMessage, sketchMessage } from "./sketch-messages";
import { type SketchAnswer, SketchSend } from "./sketch-send";
import { watchSketch } from "./sketch-watch";

export type SentAnswer = SketchAnswer & { html?: string };

type Props = Readonly<{
  sketch: string;
  html: string;
  tokens?: Record<string, string>;
  sent: SentAnswer | null;
  notesHidden: boolean;
  onNeed: (need: number) => void;
  say: ((words: string) => void) | null;
  send: (answer: SentAnswer) => void;
}>;

type Heard = {
  [Type in SketchMessage["type"]]: (
    message: Extract<SketchMessage, { type: Type }>,
  ) => void;
};

// Hears the sketch's own frame: its sandbox gives it no origin ("null"), and
// only its window is listened to. Any message shows it is alive.
function useSketch(
  frame: { current: HTMLIFrameElement | null },
  on: Heard,
): void {
  const latest = useRef(on);
  useEffect(() => {
    latest.current = on;
  });
  useEffect(() => {
    const hear = (event: MessageEvent) => {
      if (event.origin !== "null") return;
      const message = sketchMessage(event, frame.current?.contentWindow);
      if (!message) return;
      latest.current.beat({ kobble: 1, type: "beat" });
      const act = latest.current[message.type] as (one: SketchMessage) => void;
      if (message.type !== "beat") act(message);
    };
    globalThis.addEventListener("message", hear);
    return () => {
      globalThis.removeEventListener("message", hear);
    };
  }, [frame]);
}

// The frame's document: built once, and again only when Doodle's notes are
// shown or hidden, then from what is being tried.
function useDocument({
  html,
  tokens,
  notesHidden,
  says,
  state,
}: Readonly<{
  html: string;
  tokens: Record<string, string> | undefined;
  notesHidden: boolean;
  says: boolean;
  state: string | null;
}>) {
  const t = useTranslation().t;
  const build = () =>
    interactiveDocument(html, tokens ?? {}, {
      state,
      says,
      width: HTML_FRAME_WIDTH,
      notes: {
        new: t("sketch.notes.new", { label: "{label}" }),
        open: t("sketch.notes.open", { label: "{label}" }),
        hidden: notesHidden,
      },
    });
  const [built, setBuilt] = useState(() => ({ notesHidden, doc: build() }));
  if (built.notesHidden !== notesHidden)
    setBuilt({ notesHidden, doc: build() });
  return built;
}

export function InteractiveSketch(props: Props) {
  // A sketch drawn again starts again.
  return <Sketch key={props.html} {...props} />;
}

function Sketch({
  sketch,
  html,
  tokens,
  sent,
  notesHidden,
  onNeed,
  say,
  send,
}: Props) {
  const t = useTranslation().t;
  const frame = useRef<HTMLIFrameElement>(null);
  const heard = useRef(0);
  const picture = useRef(sent?.html);
  const [answer, setAnswer] = useState<SketchAnswer | null>(null);
  const [height, setHeight] = useState(200);
  // Stopped, with its last picture.
  const [stopped, setStopped] = useState<{ picture?: string } | null>(null);
  const built = useDocument({
    html,
    tokens,
    notesHidden,
    says: say !== null,
    state: answer?.state ?? sent?.state ?? null,
  });

  useSketch(frame, {
    beat: () => {
      heard.current = Date.now();
    },
    failed: () => {
      setStopped({ picture: picture.current });
    },
    size: (size) => {
      setHeight(Math.ceil(size.height));
      onNeed(size.need);
    },
    picture: (message) => {
      picture.current = message.html;
    },
    say: (message) => say?.(message.words),
    answer: ({ words, state }) => {
      setAnswer({ words, state });
    },
  });
  useEffect(() => {
    if (stopped) return;
    return watchSketch(heard, () => {
      setStopped({ picture: picture.current });
    });
  }, [stopped, built]);

  if (stopped)
    return (
      <Stopped
        sketch={sketch}
        html={stopped.picture ?? html}
        tokens={tokens}
        notesHidden={notesHidden}
        onNeed={onNeed}
      />
    );
  return (
    <>
      <iframe
        ref={frame}
        title={t("sketch.frame")}
        sandbox={SKETCH_SANDBOX}
        srcDoc={built.doc}
        className="nodrag nowheel block w-full rounded-[10px] border-0"
        style={{ height }}
      />
      <SketchSend
        answer={answer}
        sent={sent}
        send={(now) => {
          send(withPicture(now, picture.current));
        }}
      />
    </>
  );
}

const withPicture = (answer: SketchAnswer, html?: string): SentAnswer => ({
  ...answer,
  ...(html ? { html } : {}),
});

// Stopped: its last picture, still, and a way to answer in words.
function Stopped(
  drawing: Pick<Props, "sketch" | "html" | "tokens" | "notesHidden" | "onNeed">,
) {
  const t = useTranslation().t;
  return (
    <>
      <HtmlDrawing {...drawing} />
      <p role="alert" className="text-[12.5px] text-muted-foreground">
        {t("sketch.send.stopped")}
      </p>
    </>
  );
}
