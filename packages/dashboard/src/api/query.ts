// Reading from the server through TanStack Query: one client for the page,
// every answer checked with its zod schema (schemas/), and read again
// whenever Kobble's files change (the page's stream says so, client.ts).
// A refresh that fails shows as a problem, never as an empty page (a read that
// keeps its last answer keeps it, with a note).

import {
  keepPreviousData,
  QueryClient,
  replaceEqualDeep,
  useQuery,
} from "@tanstack/react-query";
import type { z } from "zod";

import {
  getWithCore,
  messageOf,
  RequestProblem,
  unreadable,
} from "./client.ts";
import { READS_OF_LABEL } from "./read-labels.ts";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // The page's stream says when something changed; asking again on its
      // own would only show a problem twice.
      retry: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  },
});

// The factory's state has a query of its own, kept from its stream.
export const STATE_KEY = ["/api/state"] as const;

// The answer at this path, checked with its schema.
export async function getChecked<T>(
  path: string,
  schema: z.ZodType<T>,
): Promise<T> {
  const { body, core } = await getWithCore(path);
  const checked = schema.safeParse(body);
  if (checked.success) return checked.data;
  throw new RequestProblem(unreadable(core));
}

// What reading this path asks TanStack Query, for a hook or a read outside
// one (queryClient.fetchQuery).
export const readOf = <T>(path: string, schema: z.ZodType<T>) => ({
  queryKey: [path],
  queryFn: () => getChecked(path, schema),
});

// `missing`: what was asked for is not there (a page for a thing that is
// gone), not a problem reading it. `stale`: a read that keeps the last
// answer (`keep`) could not read the newest, so `data` is the last good one
// and there is no `problem`.
export type Read<T> = {
  data: T | null;
  problem: string | null;
  missing?: boolean;
  stale?: boolean;
};

// The address without its query string: a read that changes its address
// (`?read=3`, `?read=4`) is still the same read.
const baseOf = (path: string) => path.split("?")[0] ?? path;

// The newest good answer at this address or one that differs only in its
// query string, from any read still in the cache.
export function lastAnswer(
  path: string,
  client: QueryClient = queryClient,
): unknown {
  const base = baseOf(path);
  let newest: { at: number; data: unknown } | undefined;
  for (const query of client.getQueryCache().findAll({
    predicate: (one) =>
      typeof one.queryKey[0] === "string" && baseOf(one.queryKey[0]) === base,
  })) {
    const { data, dataUpdatedAt } = query.state;
    if (data !== undefined && (!newest || dataUpdatedAt >= newest.at))
      newest = { at: dataUpdatedAt, data };
  }
  return newest?.data;
}

// A read that changes its address on each refresh: while the next answer
// comes in the last one stays (keepPreviousData), and what did not change in
// the new answer is the same object as before, so what shows it draws again
// only for what changed (TanStack shares only within one address).
export const keptReadOf = <T>(
  path: string,
  schema: z.ZodType<T>,
  client: QueryClient = queryClient,
) => ({
  queryKey: [path],
  queryFn: async () =>
    replaceEqualDeep(
      lastAnswer(path, client),
      await getChecked(path, schema),
    ),
  placeholderData: keepPreviousData,
});

// What a page shows from a read: the answer, or the problem when it could
// not be read; never the last answer beside a problem, unless the read keeps
// it (`keep`): then the last good answer stays and `stale` says the newest
// read failed.
export function readFrom<T>(
  query: { data: T | undefined; error: unknown },
  path: string,
  keep: boolean,
  client: QueryClient = queryClient,
): Read<T> {
  if (query.error) {
    const missing =
      query.error instanceof RequestProblem && query.error.missing;
    const last =
      keep && !missing
        ? (query.data ?? (lastAnswer(path, client) as T | undefined))
        : undefined;
    if (last !== undefined)
      return { data: last, problem: null, missing: false, stale: true };
    return {
      data: null,
      problem: missing ? null : messageOf(query.error),
      missing,
      stale: false,
    };
  }
  return {
    data: query.data ?? null,
    problem: null,
    missing: false,
    stale: false,
  };
}

// What a page shows from this path (nothing for null). With `keep`, for a
// read whose address changes on each refresh: the last answer stays while
// the next comes in, and when it fails.
export function useRead<T>(
  path: string | null,
  schema: z.ZodType<T>,
  options: { keep?: boolean } = {},
): Read<T> {
  const keep = options.keep === true;
  const query = useQuery({
    ...(keep ? keptReadOf(path ?? "", schema) : readOf(path ?? "", schema)),
    enabled: path !== null,
  });
  return readFrom(query, path ?? "", keep);
}

// Kobble's files changed: the reads the event's label names (read-labels.ts)
// are read again, or every read but the state's with no label or one that
// is not known (the promise is kept when the new answers are in).
export function readAgain(
  label?: string,
  client: QueryClient = queryClient,
): Promise<void> {
  const names = label ? READS_OF_LABEL[label] : undefined;
  return client.invalidateQueries({
    predicate: (query) => {
      const address = query.queryKey[0];
      if (address === STATE_KEY[0]) return false;
      if (!names) return true;
      return (
        typeof address === "string" &&
        names.some((name) => address.startsWith(name))
      );
    },
  });
}
