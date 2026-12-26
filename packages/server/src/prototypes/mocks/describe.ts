// Prints a folder's mocks as JSON, as its own program: reading them runs the
// prototype's code, so it runs closed, never inside Kobble (for-build.ts).

import { loadMocks } from "./files.ts";

const listed = (await loadMocks(process.argv[2] ?? "")).map(
  ({ file, name, method, path, takes, gives, notYet }) => ({
    file,
    name,
    ...(method ? { request: `${method} ${path ?? ""}` } : {}),
    takes,
    gives,
    notYet,
  }),
);
process.stdout.write(JSON.stringify(listed));
