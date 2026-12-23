// Add: the popup that only throws things in. Tiles for what can be added (an
// interview recording, a video call, a document, a message), files dropped
// on it or text pasted, and one button, "Add and let Sieve read". Nothing is
// decided here: the interview is kept at once and Sieve reads it in the
// background; what it finds shows up in the list.

import { FileText, Mic, MessageSquareText, Plus, Video } from "lucide-react";
import {
  type DragEvent,
  type ReactNode,
  type RefObject,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const TILES: {
  id: "audio" | "video" | "document" | "message";
  icon: ReactNode;
  accept: string;
}[] = [
  { id: "audio", icon: <Mic aria-hidden />, accept: "audio/*" },
  { id: "video", icon: <Video aria-hidden />, accept: "video/*" },
  {
    id: "document",
    icon: <FileText aria-hidden />,
    accept: ".txt,.md,.pdf,.docx,.vtt,.srt",
  },
  { id: "message", icon: <MessageSquareText aria-hidden />, accept: "" },
];

// A file as the server takes it: its name and its bytes as a data address.
const readFile = (file: File) =>
  new Promise<{ name: string; data: string }>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        name: file.name,
        data: typeof reader.result === "string" ? reader.result : "",
      });
    };
    reader.onerror = () => {
      reject(new Error(reader.error?.message ?? "The file could not be read."));
    };
    reader.readAsDataURL(file);
  });

function Tiles({ onPick }: Readonly<{ onPick: (accept: string) => void }>) {
  const t = useTranslation().t;
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {TILES.map((tile) => (
        <button
          key={tile.id}
          type="button"
          onClick={() => {
            onPick(tile.accept);
          }}
          className="grid cursor-pointer justify-items-center gap-1.5 rounded-[12px] border border-border bg-panel px-2 py-3 text-[13px] hover:bg-hover [&_svg]:size-[22px]"
        >
          {tile.icon}
          {t(`signals.add.tiles.${tile.id}`)}
        </button>
      ))}
    </div>
  );
}

// Where a file is dropped or text pasted.
function DropArea({
  file,
  text,
  area,
  onFile,
  onText,
}: Readonly<{
  file: File | null;
  text: string;
  area: RefObject<HTMLTextAreaElement | null>;
  onFile: (file: File | null) => void;
  onText: (text: string) => void;
}>) {
  const t = useTranslation().t;
  const [over, setOver] = useState(false);
  const drop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    const [dropped] = event.dataTransfer.files;
    if (dropped) onFile(dropped);
  };
  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => {
        setOver(false);
      }}
      onDrop={drop}
      className={cn(
        "grid gap-2 rounded-[12px] border border-dashed border-border p-3",
        over && "border-foreground bg-wash",
      )}
    >
      {file ? (
        <p className="m-0 flex items-center gap-2 text-[13.5px]">
          <span className="min-w-0 flex-1 truncate font-medium">
            {file.name}
          </span>
          <button
            type="button"
            onClick={() => {
              onFile(null);
            }}
            className="cursor-pointer text-[13px] text-blue hover:underline"
          >
            {t("signals.add.remove")}
          </button>
        </p>
      ) : (
        <p className="m-0 text-[13px] text-muted-foreground">
          {t("signals.add.drop")}
        </p>
      )}
      <textarea
        ref={area}
        value={text}
        disabled={file !== null}
        placeholder={t("signals.add.paste")}
        aria-label={t("signals.add.paste")}
        onChange={(event) => {
          onText(event.target.value);
        }}
        className="min-h-[110px] resize-y rounded-[8px] border border-border bg-white p-2.5 text-[13.5px] disabled:opacity-50"
      />
    </div>
  );
}

// Sends what was put in; the popup closes when it is kept.
function useAdd(
  file: File | null,
  text: string,
  onKept: () => void,
  onSaid: (said: string) => void,
) {
  const [busy, setBusy] = useState(false);
  const add = () => {
    setBusy(true);
    (file ? readFile(file) : Promise.resolve(undefined))
      .then((sent) => post("/api/kobble/interviews", { text, file: sent }))
      .then(
        () => {
          setBusy(false);
          onKept();
        },
        (error: unknown) => {
          setBusy(false);
          onSaid(messageOf(error));
        },
      );
  };
  return { busy, add };
}

export function AddInterview({
  open,
  onOpenChange,
  onSaid,
}: Readonly<{
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaid: (said: string) => void;
}>) {
  const t = useTranslation().t;
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("");
  const { busy, add } = useAdd(
    file,
    text,
    () => {
      setFile(null);
      setText("");
      onOpenChange(false);
    },
    onSaid,
  );
  const picker = useRef<HTMLInputElement>(null);
  const area = useRef<HTMLTextAreaElement>(null);
  const pick = (accept: string) => {
    if (accept === "") {
      area.current?.focus();
      return;
    }
    if (picker.current) {
      picker.current.accept = accept;
      picker.current.click();
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="grid gap-3 sm:max-w-[560px]">
        <DialogTitle className="text-[16px] font-semibold">
          {t("signals.add.title")}
        </DialogTitle>
        <DialogDescription className="text-[13px] text-muted-foreground">
          {t("signals.add.about")}
        </DialogDescription>
        <Tiles onPick={pick} />
        <input
          ref={picker}
          type="file"
          className="sr-only"
          aria-label={t("signals.add.pickFile")}
          onChange={(event) => {
            setFile(event.target.files?.[0] ?? null);
            event.target.value = "";
          }}
        />
        <DropArea
          file={file}
          text={text}
          area={area}
          onFile={setFile}
          onText={setText}
        />
        <Button
          busy={busy}
          disabled={busy || (file === null && text.trim() === "")}
          onClick={add}
          className="justify-self-end rounded-full"
        >
          <Plus aria-hidden />
          {t("signals.add.go")}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
