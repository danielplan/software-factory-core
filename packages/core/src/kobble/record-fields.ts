// The fields Kobble's records share (schemas.ts).

import { z } from "zod";

// An id that is also a file or folder name: letters, digits and dashes.
export const fileId = z
  .string()
  .regex(
    /^[A-Za-z0-9][A-Za-z0-9-]*$/,
    "only letters, digits and dashes, starting with a letter or digit",
  );
export const text = z.string().trim().min(1);
export const time = z.iso.datetime({ offset: true });
