// Prototype (made-up data): the Add popup on Signals. Throw something in:
// the kinds it takes are shown as tiles; drop files or paste text.

import {
  FileAudio,
  FileText,
  Film,
  Image,
  MessageSquareText,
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
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const KINDS: { label: string; hint: string; icon: ReactNode; tone: string }[] =
  [
    {
      label: "Interview",
      hint: "mp3, m4a, wav",
      icon: <FileAudio />,
      tone: "bg-[#7a5af8]/12 text-[#6a47e0]",
    },
    {
      label: "Video call",
      hint: "mp4, mov",
      icon: <Film />,
      tone: "bg-[#e5484d]/10 text-[#e5484d]",
    },
    {
      label: "Document",
      hint: "PDF, Word, txt",
      icon: <FileText />,
      tone: "bg-[#3156d8]/10 text-[#3156d8]",
    },
    {
      label: "Screenshot",
      hint: "png, jpg",
      icon: <Image />,
      tone: "bg-[#1f9a6e]/10 text-[#1f9a6e]",
    },
    {
      label: "Message",
      hint: "chat, email, notes",
      icon: <MessageSquareText />,
      tone: "bg-[#e9a23b]/15 text-[#a8690f]",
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
  const [files, setFiles] = useState<string[]>([]);
  const [text, setText] = useState("");
  const [over, setOver] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  const take = (list: FileList | null) => {
    if (list)
      setFiles((all) => [...all, ...Array.from(list).map((f) => f.name)]);
  };
  const ready = files.length > 0 || text.trim().length > 0;
  const go = () => {
    onAdd(files[0] ?? "Pasted notes");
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
      <DialogContent className="max-w-[540px] gap-4">
        <DialogHeader>
          <DialogTitle>Throw something in</DialogTitle>
          <DialogDescription>
            Sieve reads it and pulls out what people asked for.
          </DialogDescription>
        </DialogHeader>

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
            "grid gap-4 rounded-xl border-2 border-dashed border-border px-4 py-5 text-center",
            over && "border-blue bg-picked",
          )}
        >
          <div className="grid grid-cols-5 gap-2">
            {KINDS.map((k) => (
              <div key={k.label} className="grid justify-items-center gap-1">
                <span
                  className={cn(
                    "grid size-12 place-items-center rounded-2xl [&_svg]:size-6",
                    k.tone,
                  )}
                >
                  {k.icon}
                </span>
                <b className="text-[12.5px]">{k.label}</b>
                <span className="text-[11px] leading-tight text-muted-foreground">
                  {k.hint}
                </span>
              </div>
            ))}
          </div>
          <div className="grid justify-items-center gap-1.5">
            <span className="flex items-center gap-1.5 text-[13.5px] font-medium">
              <Upload className="size-4 text-muted-foreground" /> Drop them here
            </span>
            <Button
              size="sm"
              variant="outline"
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
        </div>

        {files.map((f) => (
          <div
            key={f}
            className="flex items-center gap-2.5 rounded-lg bg-surface px-3 py-2 text-[13px]"
          >
            <FileText className="size-4 text-muted-foreground" />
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
          placeholder="Or paste a message, an email or what a customer said"
          className="min-h-[80px]"
        />
        <div className="flex items-center justify-between">
          <span className="text-[12px] text-muted-foreground">
            Files stay on this computer.
          </span>
          <Button disabled={!ready} onClick={go}>
            Add and let Sieve read
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
