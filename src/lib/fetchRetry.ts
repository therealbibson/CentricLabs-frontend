// How the store talks to the backend on a bad connection.
//
// GETs are safe to retry: reading the same thing twice changes nothing,
// so a request that dies on a poor connection is tried again a few
// times before giving up. That covers the two common failures here —
// a dropped mobile connection, and Render waking from a cold start
// (the first attempt wakes it, the retry lands once it is warm).
//
// Writes (POST / PUT / DELETE) are never retried here: a dropped
// response could mean the server already did the work, and retrying
// could double-charge, double-order or double-claim. Callers that
// need a write retried must do it themselves, knowing the risk.

const ATTEMPTS = 3;
const BACKOFF_MS = [700, 1600];
const TIMEOUT_MS = 20_000;

export const CONNECTION_ERROR =
  "Could not reach the store — check your connection and try again.";

function isRetryableFailure(err: unknown): boolean {
  // A dropped connection surfaces as a TypeError in the browser
  // ("Failed to fetch"), and a request we aborted ourselves on
  // timeout is an AbortError. Both are worth trying again.
  return (
    err instanceof TypeError ||
    (err instanceof Error && err.name === "AbortError")
  );
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function fetchWithRetry(
  url: string,
  init?: RequestInit,
): Promise<Response> {
  const method = (init?.method ?? "GET").toUpperCase();
  const retryableMethod = method === "GET";
  let lastError: unknown = null;

  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(url, { ...init, signal: controller.signal });
      // 2xx: done. 4xx: the request itself is wrong, retrying will not
      // help. 5xx on a GET: wait, then try again. On the last attempt
      // the response is returned as-is so the caller can report the
      // server's own status.
      if (
        res.ok ||
        res.status < 500 ||
        !retryableMethod ||
        attempt === ATTEMPTS - 1
      ) {
        return res;
      }
      lastError = new Error(`Request failed (${res.status})`);
    } catch (err) {
      lastError = err;
      if (!retryableMethod || !isRetryableFailure(err) || attempt === ATTEMPTS - 1) {
        throw friendlyError(err);
      }
    } finally {
      clearTimeout(timer);
    }
    await sleep(BACKOFF_MS[Math.min(attempt, BACKOFF_MS.length - 1)]);
  }
  throw friendlyError(lastError);
}

function friendlyError(err: unknown): Error {
  if (isRetryableFailure(err)) return new Error(CONNECTION_ERROR);
  return err instanceof Error ? err : new Error(CONNECTION_ERROR);
}
