// Sprocket's one window. The bar, where people type right away, grows into
// it; Send feedback and Report this error open it too. A change to the
// product that Sprocket hands to Doodle stays in it: the extension draws
// the plan there (its Dock), and the window grows wide for checking the
// plan and handing it off. Its opening fits the page
// you are on and offers a waiting error first; a question goes to the
// support kobold, a wish or something wrong builds a post live
// (kobold-chat.tsx, the script in tell-kobold.ts). What was sent lives on
// the Signals page (Feedback). The new words are in English only for now.

import { type ComponentType, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

import { post } from "@/api/client";
import {
  SprocketAsk,
  SprocketBar,
  SprocketDock,
  SprocketHead,
} from "@/components/layout/sprocket-dock";

import type { DockProps, DockSize } from "@/lib/page-module";
import type { Page } from "@/lib/routes";
import { onAskSupport } from "@/lib/ask-support";
import { useSupport } from "./use-support";

import { useMine } from "@/api/feedback-board";
import { Feed, LiveCard, SimilarAsYouType } from "./kobold-chat";
import { AskFeed, Input } from "./sprocket-input";
import { Opening } from "./sprocket-opening";
import {
  askMode,
  back,
  moved,
  onOpen,
  type Thread,
  useThread,
} from "./tell-kobold";

// Opens on a request (Send feedback, Report this error), ⌘J and a question
// asked from elsewhere; Escape shrinks it to the bar. It never opens by
// itself, except when Sprocket brings work into it (a plan with Doodle).
function useWindowKeys(
  page: Page,
  where: string,
  begun: boolean,
  setSize: (size: (was: DockSize) => DockSize) => void,
) {
  const started = useRef(begun);
  useEffect(() => {
    started.current = begun;
  }, [begun]);
  useEffect(() => {
    const opened = onOpen(() => {
      setSize((was) => (was === "bar" ? "window" : was));
    });
    const key = (event: KeyboardEvent) => {
      // ⌘J opens the window and closes it again; with nothing going on,
      // it opens on a new question, as a click on "Ask anything" does.
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "j") {
        event.preventDefault();
        if (!started.current) askMode(where, "now");
        setSize((was) => (was === "bar" ? "window" : "bar"));
      }
      if (event.key === "Escape") setSize(() => "bar");
    };
    window.addEventListener("keydown", key);
    const asked = onAskSupport((text) => {
      askMode(where, false);
      setSize(() => "window");
      void post("/api/kobble/support", { text, page }).catch(() => undefined);
    });
    return () => {
      opened();
      window.removeEventListener("keydown", key);
      asked();
    };
  }, [page, where, setSize]);
}

// The work Sprocket brought into its window (an exploration planned with
// Doodle): the newest one, opening the window when it comes while the page
// is open; one from before the page was opened waits in the bar.
function useJoined(setSize: (size: DockSize) => void) {
  const support = useSupport();
  const joined = support?.joined ?? null;
  const [id, setId] = useState<string | null>(null);
  const seen = useRef<number | null>(null);
  useEffect(() => {
    // Not read yet: nothing to tell new from old.
    if (!support) return;
    if (!joined) {
      seen.current = seen.current ?? 0;
      return;
    }
    if (seen.current !== null && joined.n <= seen.current) return;
    const fresh = seen.current !== null;
    seen.current = joined.n;
    setId(joined.exploration);
    if (fresh) setSize("window");
  }, [support, joined, setSize]);
  return {
    id,
    clear: () => {
      setId(null);
    },
  };
}

// A feedback post being told, not finished: the bar offers to go back to it.
const telling = (thread: Thread | null) =>
  thread !== null && !["choose", "ask", "sent"].includes(thread.step);

// Made-up plan for the prototype (?state=plan): says so on its face.
const DemoDock: ComponentType<DockProps> = () => (
  <div className="flex-1 overflow-auto p-5 text-[13px]">
    <p className="font-medium">Plan with Doodle (made-up, for trying)</p>
    <p className="mt-2 text-muted-foreground">
      Doodle: Which styling feels right? You are in the middle of this chat;
      reporting a bug will not lose it.
    </p>
  </div>
);
const DEMO = new URLSearchParams(window.location.search).get("state") === "plan";

export function SprocketWindow({
  page,
  Dock: RealDock,
}: Readonly<{ page: Page; Dock?: ComponentType<DockProps> }>) {
  const Dock = DEMO ? DemoDock : RealDock;
  const where = useTranslation().t(`shell.pages.${page}`);
  const [size, setSize] = useState<DockSize>("bar");
  const thread = useThread();
  const real = useJoined(setSize);
  const joined = DEMO ? { id: "demo", clear: real.clear } : real;
  useEffect(() => {
    if (DEMO) setSize("window");
  }, []);
  const docked = Boolean(Dock && joined.id);
  useWindowKeys(page, where, thread !== null || docked, setSize);
  // The post the chat follows moved on the board: the kobold says so.
  const mine = useMine();
  const followed = mine.find((one) => one.number === thread?.follows);
  useEffect(() => {
    if (followed) moved(followed.number, followed.state);
  }, [followed]);
  const shrink = () => {
    setSize("bar");
  };
  // While a plan is in the window, Send feedback opens a Report tab next to
  // it; the plan stays mounted, so its chat is not lost.
  const [view, setView] = useState<"plan" | "report">("plan");
  const variant =
    new URLSearchParams(window.location.search).get("variant") ?? "A";
  useEffect(
    () =>
      onOpen(() => {
        setView("report");
      }),
    [],
  );
  if (Dock && joined.id) {
    const report = view === "report";
    const tab = (on: boolean) =>
      cn(
        "rounded-full px-3 py-1 text-[12px] font-medium",
        on
          ? "bg-wash text-wash-foreground"
          : "text-muted-foreground hover:text-foreground",
      );
    return (
      <SprocketDock open={size !== "bar"} size={size} onShrink={shrink}>
        {size !== "bar" && variant === "A" && (
          <div className="flex flex-none gap-1 border-b border-border px-3 py-2">
            <button type="button" className={tab(!report)} onClick={() => { setView("plan"); }}>
              Plan
            </button>
            <button type="button" className={tab(report)} onClick={() => { setView("report"); }}>
              Report a bug
            </button>
          </div>
        )}
        {size !== "bar" && variant === "B" && (
          <div className="flex flex-none justify-end border-b border-border px-3 py-1.5">
            <button
              type="button"
              className="text-[12px] text-muted-foreground hover:text-foreground hover:underline"
              onClick={() => { setView(report ? "plan" : "report"); }}
            >
              {report ? "← Back to the plan" : "Report a bug"}
            </button>
          </div>
        )}
        <div className={cn("flex min-h-0 flex-1 flex-col", report && "hidden")}>
          <Dock
            id={joined.id}
            size={size}
            onSize={setSize}
            onDone={() => {
              joined.clear();
              setSize("bar");
              void post("/api/kobble/support/new").catch(() => undefined);
            }}
          />
        </div>
        {report && (
          <div className="mx-auto flex min-h-0 w-full max-w-[30rem] flex-1 flex-col">
            {thread ? (
              <Chat thread={thread} page={page} />
            ) : (
              <button
                type="button"
                className="m-4 rounded-lg border border-border p-3 text-left text-[13px]"
                onClick={() => askMode(where, "now")}
              >
                Tell Sprocket what went wrong
              </button>
            )}
          </div>
        )}
      </SprocketDock>
    );
  }
  const open = size !== "bar";
  return (
    <SprocketDock open={open} small={!telling(thread)} onShrink={shrink}>
      {open && thread ? (
        <div
          className="flex min-h-0 flex-1 flex-col motion-safe:animate-rise"
          style={{ animationDelay: "120ms" }}
        >
          <SprocketHead onClose={shrink}>
            {thread.step !== "choose" && <StartOver />}
          </SprocketHead>
          <Chat thread={thread} page={page} />
        </div>
      ) : (
        <Closed
          thread={thread}
          onOpen={() => {
            setSize("window");
          }}
          onAsk={() => {
            if (thread?.step !== "ask") askMode(where, "now");
            setSize("window");
          }}
        />
      )}
    </SprocketDock>
  );
}

// The closed window: back to a feedback post half told, or the small
// "Ask anything" pill that opens the chat.
function Closed({
  thread,
  onOpen,
  onAsk,
}: Readonly<{
  thread: Thread | null;
  onOpen: () => void;
  onAsk: () => void;
}>) {
  if (telling(thread)) return <Bar onOpen={onOpen} />;
  return <Ask onOpen={onAsk} />;
}

// Nothing going on: "Ask anything", or what Sprocket does while it answers.
function Ask({ onOpen }: Readonly<{ onOpen: () => void }>) {
  const t = useTranslation().t;
  const working = useSupport()?.writing != null;
  return (
    <SprocketAsk
      working={working}
      line={
        working
          ? t("support.answering", { name: "Sprocket" })
          : t("support.askAnything")
      }
      onOpen={onOpen}
    />
  );
}

// A feedback post half told: the bar goes back to it.
function Bar({ onOpen }: Readonly<{ onOpen: () => void }>) {
  const all = useTranslation().t;
  return (
    <SprocketBar
      working={false}
      line={all("support.carryOn")}
      onOpen={onOpen}
    />
  );
}

// Once a conversation has begun: Start over.
function StartOver() {
  const t = useTranslation().t;
  return (
    <button
      type="button"
      onClick={() => {
        back();
        void post("/api/kobble/support/new").catch(() => undefined);
      }}
      className="px-1.5 text-[12px] text-muted-foreground hover:text-foreground hover:underline"
    >
      {t("feedback.window.startOver")}
    </button>
  );
}

// What the window shows for the step the chat is at.
function Body({ thread, page }: Readonly<{ thread: Thread; page: Page }>) {
  if (thread.step === "choose") return <Opening page={page} thread={thread} />;
  if (thread.step === "ask") return <AskFeed thread={thread} page={page} />;
  return (
    <>
      <LiveCard thread={thread} />
      <Feed thread={thread} />
    </>
  );
}

function Chat({ thread, page }: Readonly<{ thread: Thread; page: Page }>) {
  const [text, setText] = useState("");
  return (
    <>
      <Body thread={thread} page={page} />
      <SimilarAsYouType
        text={text}
        thread={thread}
        onThumb={() => {
          setText("");
        }}
      />
      <Input page={page} thread={thread} text={text} onText={setText} />
    </>
  );
}
