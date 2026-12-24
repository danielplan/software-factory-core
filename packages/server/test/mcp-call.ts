// One message to a browser's MCP server, as a session sends it: the answer,
// and the session it belongs to.

export async function call(url: string, session: string, body: object) {
  const got = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      ...(session ? { "mcp-session-id": session } : {}),
    },
    body: JSON.stringify({ jsonrpc: "2.0", ...body }),
    signal: AbortSignal.timeout(30_000),
  });
  return {
    id: got.headers.get("mcp-session-id") ?? session,
    said: await got.text(),
  };
}
