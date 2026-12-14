// Prototype (made-up data): the Add popup on Signals. Two tabs: throw in
// something (files, audio, pasted text) or choose sources from a ready-made
// list. Anything outside the list is a factory card, not set up here.

import {
  Check,
  FileAudio,
  Inbox,
  MessageSquareHeart,
  SquarePlus,
  FlaskConical,
  RefreshCcw,
  Upload,
  X,
} from "lucide-react";
import { type ReactNode, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

type Source = {
  id: string;
  name: string;
  line: string;
  icon: ReactNode;
  tone: string;
  on: boolean;
};

const READY: Source[] = [
  {
    id: "backlog",
    name: "Code host issues",
    line: "Open issues become signals",
    icon: <Inbox />,
    tone: "bg-[#8a91a3]/15 text-[#5f6678]",
    on: true,
  },
  {
    id: "app",
    name: "Live app",
    line: "Reports and errors from real use",
    icon: <SquarePlus />,
    tone: "bg-source-app/10 text-source-app",
    on: true,
  },
  {
    id: "board",
    name: "Feedback board",
    line: "Posts from your customers",
    icon: <MessageSquareHeart />,
    tone: "bg-[#8b8ff0]/12 text-[#6366d8]",
    on: true,
  },
  {
    id: "retro",
    name: "Retrospectives",
    line: "What the team learned after a build",
    icon: <RefreshCcw />,
    tone: "bg-[#0f7f8c]/10 text-[#0f7f8c]",
    on: false,
  },
  {
    id: "tests",
    name: "Persona day tests",
    line: "What the personas ran into",
    icon: <FlaskConical />,
    tone: "bg-source-test/10 text-source-test",
    on: false,
  },
];

export function AddDialog({
  open,
  onClose,
  onAdd,
}: Readonly<{
  open: boolean;
  onClose: () => void;
  onAdd: (what: string) => void;
}>) {
  const [tab, setTab] = useState<"throw" | "sources">("throw");
  const [files, setFiles] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [over, setOver] = useState(false);
  const [sources, setSources] = useState(READY);
  const pick = useRef<HTMLInputElement>(null);
  const take = (list: FileList | null) => {
    if (list)
      setFiles((all) => [...all, ...Array.from(list).map((f) => f.name)]);
  };
  const ready = files.length > 0 || text.trim().length > 0;
  const go = () => {
    onAdd(
      files[0] ?? "Pasted notes",
    );
    setFiles([]);
    setText("");
    onClose();
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DialogContent className="max-w-[520px] gap-4">
        <DialogHeader>
          <DialogTitle>Add to Signals</DialogTitle>
          <DialogDescription>
            Sieve reads what you add and sorts it by request.
          </DialogDescription>
        </DialogHeader>

        <div className="flex gap-1 rounded-lg bg-surface p-1 text-[13px] font-medium">
          {(
            [
              ["throw", "Throw in"],
              ["sources", "Sources"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
              }}
              className={cn(
                "h-8 flex-1 rounded-md",
                tab === id
                  ? "bg-card shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "throw" ? (
          <div className="grid gap-3">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setOver(true);
              }}
              onDragLeave={() => {
                setOver(false);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setOver(false);
                take(e.dataTransfer.files);
              }}
              className={cn(
                "grid place-items-center gap-1 rounded-xl border-2 border-dashed border-border px-4 py-7 text-center",
                over && "border-blue bg-picked",
              )}
            >
              <span className="grid size-10 place-items-center rounded-full bg-wash text-wash-foreground">
                <Upload className="size-5" />
              </span>
              <b className="text-[14px]">Drop an interview, notes or a document</b>
              <span className="text-[12.5px] text-muted-foreground">
                Audio, text, PDF or Word
              </span>
              <Button
                size="sm"
                variant="outline"
                className="mt-1.5"
                onClick={() => pick.current?.click()}
              >
                Choose files
              </Button>
              <input
                ref={pick}
                type="file"
                multiple
                hidden
                onChange={(e) => {
                  take(e.target.files);
                }}
              />
            </div>

            {files.map((f) => (
              <div
                key={f}
                className="flex items-center gap-2.5 rounded-lg bg-surface px-3 py-2 text-[13px]"
              >
                <FileAudio className="size-4 text-[#6a47e0]" />
                <span className="flex-1 truncate">{f}</span>
                <button
                  type="button"
                  aria-label="Remove"
                  onClick={() => {
                    setFiles((all) => all.filter((one) => one !== f));
                  }}
                >
                  <X className="size-4 text-faint" />
                </button>
              </div>
            ))}

            <Textarea
              value={text}
              onChange={(e) => {
                setText(e.target.value);
              }}
              placeholder="Or paste notes, a message or what a customer said"
              className="min-h-[88px]"
            />
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-muted-foreground">
                Files stay on this computer.
              </span>
              <Button disabled={!ready} onClick={go}>
                Add and let Sieve read
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid gap-2">
            {sources.map((s) => (
              <label
                key={s.id}
                className="flex items-center gap-3 rounded-xl border border-border px-3.5 py-2.5"
              >
                <span
                  className={cn(
                    "grid size-[34px] flex-none place-items-center rounded-full [&_svg]:size-[17px]",
                    s.tone,
                  )}
                >
                  {s.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block text-[13.5px]">{s.name}</b>
                  <span className="text-[12.5px] text-muted-foreground">
                    {s.line}
                  </span>
                </span>
                {s.on && (
                  <Check className="size-4 text-source-app" aria-hidden />
                )}
                <Switch
                  checked={s.on}
                  onCheckedChange={(on) => {
                    setSources((all) =>
                      all.map((one) =>
                        one.id === s.id ? { ...one, on } : one,
                      ),
                    );
                  }}
                />
              </label>
            ))}
            <p className="m-1 text-[12px] text-muted-foreground">
              Connected sources are brought in about every 30 minutes. Anything
              else is a card for the factory.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
