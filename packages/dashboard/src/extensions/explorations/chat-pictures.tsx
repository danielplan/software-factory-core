// Pictures put in the exploration's chat with the words: the shared pieces
// (components/chat-pictures.tsx), with where this exploration keeps them.

import { SentPictures as Sent } from "@/components/chat-pictures";

export {
  type ChatPictures,
  PictureButton,
  PicturesToSend,
  useChatPictures,
} from "@/components/chat-pictures";

// The pictures in a sent message of the exploration's chat.
export function SentPictures({
  exploration,
  pictures,
}: Readonly<{ exploration: string; pictures: string[] }>) {
  return (
    <Sent
      pictures={pictures}
      address={(name) =>
        `/api/kobble/explorations/picture?id=${encodeURIComponent(exploration)}&name=${encodeURIComponent(name)}`
      }
    />
  );
}
