// Pictures put in a chat with a kobold with the words, to show it what
// they mean ("this, not that"), in every chat (Sprocket's window and an
// exploration's group chat): pasted into the box, dropped on it or
// chosen with the picture button, shown small above the words until sent,
// each with a way to take it off; in the sent message, small pictures that
// open full size. Only the pictures the kobold can look at itself (as on
// the board: PNG, JPEG, GIF or WebP, up to 3.7 MB).

import { ImagePlus, X } from "lucide-react";
import {
  type ClipboardEvent,
  type DragEvent,
  useCallback,
  useRef,
  useState,
} from "react";
import { useTranslation } from "react-i18next";

import { inProject } from "@/api/project";
import { Button } from "@/components/ui/button";

import { cn } from "@/lib/utils";

// As many as the server takes in one message.
const MOST_PICTURES = 6;
// Up to 3.75 MB, as Claude takes pictures.
const MOST_BYTES = (5 * 1024 * 1024 * 3) / 4;

const PICTURE_KINDS = "image/png,image/jpeg,image/gif,image/webp";

const isPicture = (file: Pick<File, "type" | "size">) =>
  PICTURE_KINDS.split(",").includes(file.type) && file.size <= MOST_BYTES;

function read(file: File): Promise<string> {
  return new Promise((done, fail) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") done(reader.result);
      else fail(new Error("unreadable"));
    };
    reader.onerror = () => {
      fail(new Error("unreadable"));
    };
    reader.readAsDataURL(file);
  });
}

// The pictures waiting to be sent with the words, and how they come in.
export function useChatPictures(onRefused: (problem: string) => void) {
  const t = useTranslation().t;
  const [pictures, setPictures] = useState<string[]>([]);
  const [dropping, setDropping] = useState(false);
  const add = useCallback(
    (files: File[]) => {
      const fit = files.filter(isPicture);
      if (fit.length < files.length) onRefused(t("chat.pictures.only"));
      Promise.all(fit.map(read)).then(
        (read) => {
          setPictures((now) => [...now, ...read].slice(0, MOST_PICTURES));
        },
        () => {
          onRefused(t("chat.pictures.unreadable"));
        },
      );
    },
    [onRefused, t],
  );
  // Files pasted or dropped are taken; pasted words are left to the box.
  const take = (event: ClipboardEvent | DragEvent, files: FileList) => {
    if (files.length === 0) return;
    event.preventDefault();
    event.stopPropagation();
    add(Array.from(files));
  };
  return {
    pictures,
    dropping,
    full: pictures.length >= MOST_PICTURES,
    add,
    remove: (at: number) => {
      setPictures((now) => now.filter((_, index) => index !== at));
    },
    clear: () => {
      setPictures([]);
    },
    // For the box: what is pasted into it or dropped on it.
    onPaste: (event: ClipboardEvent) => {
      take(event, event.clipboardData.files);
    },
    onDragOver: (event: DragEvent) => {
      if (!event.dataTransfer.types.includes("Files")) return;
      event.preventDefault();
      setDropping(true);
    },
    onDragLeave: () => {
      setDropping(false);
    },
    onDrop: (event: DragEvent) => {
      setDropping(false);
      take(event, event.dataTransfer.files);
    },
  };
}

export type ChatPictures = ReturnType<typeof useChatPictures>;

// The pictures to be sent, small, above the words.
export function PicturesToSend({
  pictures,
}: Readonly<{ pictures: ChatPictures }>) {
  const t = useTranslation().t;
  if (pictures.pictures.length === 0) return null;
  return (
    <div className="flex w-full flex-wrap gap-2 px-3 pt-3">
      {pictures.pictures.map((data, at) => (
        <div key={at} className="relative">
          <img
            src={data}
            alt={t("chat.pictures.one", { n: at + 1 })}
            className="size-14 rounded-md border border-border object-cover"
          />
          <button
            type="button"
            aria-label={t("chat.pictures.remove")}
            title={t("chat.pictures.remove")}
            onClick={() => {
              pictures.remove(at);
            }}
            className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full border border-border bg-card text-muted-foreground hover:text-foreground"
          >
            <X aria-hidden className="size-3" />
          </button>
        </div>
      ))}
    </div>
  );
}

// The button that chooses pictures from the computer.
export function PictureButton({
  pictures,
}: Readonly<{ pictures: ChatPictures }>) {
  const t = useTranslation().t;
  const chooser = useRef<HTMLInputElement>(null);
  return (
    <>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        className="rounded-full text-muted-foreground"
        aria-label={t("chat.pictures.add")}
        title={t("chat.pictures.add")}
        disabled={pictures.full}
        onClick={() => chooser.current?.click()}
      >
        <ImagePlus aria-hidden className="size-4" />
      </Button>
      <input
        ref={chooser}
        type="file"
        accept={PICTURE_KINDS}
        multiple
        hidden
        onChange={(event) => {
          pictures.add(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
    </>
  );
}

// The pictures in a sent message, small; each opens full size. `address`
// says where the page gets a picture by its name.
export function SentPictures({
  pictures,
  address,
  className,
}: Readonly<{
  pictures: string[];
  address: (name: string) => string;
  className?: string;
}>) {
  const t = useTranslation().t;
  return (
    <div className={cn("flex flex-wrap justify-end gap-1.5", className)}>
      {pictures.map((name, at) => (
        <a
          key={name}
          href={inProject(address(name))}
          target="_blank"
          rel="noreferrer"
        >
          <img
            src={inProject(address(name))}
            alt={t("chat.pictures.one", { n: at + 1 })}
            className="max-h-40 max-w-[220px] rounded-lg border border-border object-cover"
          />
        </a>
      ))}
    </div>
  );
}
