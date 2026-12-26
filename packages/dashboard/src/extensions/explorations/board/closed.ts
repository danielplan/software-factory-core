// A sent or dropped exploration's board stays as it was: read only.

import { createContext } from "react";

export const isClosed = (status: string) =>
  status === "handed-off" || status === "dropped";

export const BoardClosed = createContext(false);
