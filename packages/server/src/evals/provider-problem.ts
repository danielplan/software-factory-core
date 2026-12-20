// Provider output can include machine paths, account details and prompt text.
export function providerProblem(error = ""): string {
  if (/sandbox-exec.*Operation not permitted/i.test(error))
    return "Restricted provider thread could not execute its filesystem helper";
  if (/ENOENT|not found|not installed/i.test(error))
    return "Provider executable unavailable";
  if (/sign.?in|log.?in|authentication|unauthorized/i.test(error))
    return "Provider sign-in unavailable";
  if (/usage limit|rate limit|quota/i.test(error))
    return "Provider usage limit reached";
  if (/time limit|timed out/i.test(error)) return "Provider turn timed out";
  return "Provider could not complete its turn";
}
