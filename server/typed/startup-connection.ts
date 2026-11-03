import { setTimeout as delay } from 'node:timers/promises';

const retryDelays = [1_000, 2_000, 4_000] as const;
const transientCodes = new Set([
  'ETIMEDOUT', 'ECONNRESET', 'ECONNREFUSED', 'EPIPE', 'EAI_AGAIN',
  '08000', '08001', '08003', '08006', '57P01', '57P02', '57P03',
]);
// pg-pool's acquisition timeout has no error code. Match its exact messages,
// not arbitrary messages containing "timeout" (which can mask TLS/SQL errors).
const transientMessages = new Set([
  'Connection terminated due to connection timeout',
  'Connection terminated unexpectedly',
  'timeout exceeded when trying to connect',
]);

interface ConnectionSource<Client> { connect(): Promise<Client> }
export interface StartupRetryNotice {
  readonly attempt: number;
  readonly nextAttempt: number;
  readonly delayMs: number;
}
export interface StartupConnectionOptions {
  readonly wait?: (milliseconds: number) => Promise<void>;
  readonly onRetry?: (notice: StartupRetryNotice) => void;
}

function isTransientConnectionError(error: unknown): boolean {
  const visited = new Set<object>();
  let current: unknown = error;
  // Every cause must be recognized. Authentication/certificate/unknown errors
  // take precedence even when wrapped by an otherwise retryable timeout.
  while (current !== undefined) {
    if (typeof current !== 'object' || current === null || visited.has(current) || visited.size >= 8) return false;
    visited.add(current);
    const item = current as { code?: unknown; message?: unknown; cause?: unknown };
    if (item.code !== undefined) {
      if (typeof item.code !== 'string' || !transientCodes.has(item.code)) return false;
    } else if (typeof item.message !== 'string' || !transientMessages.has(item.message)) return false;
    current = item.cause;
  }
  return visited.size > 0;
}

/** Only acquire the startup client. Never wrap migration SQL or request writes. */
export async function acquireStartupClient<Client>(
  source: ConnectionSource<Client>,
  options: StartupConnectionOptions = {},
): Promise<Client> {
  const wait = options.wait ?? (async milliseconds => { await delay(milliseconds); });
  const onRetry = options.onRetry ?? (notice => {
    // Do not log error objects/messages: they may include database credentials.
    console.warn(`Startup database connection unavailable; retry ${notice.nextAttempt}/4 in ${notice.delayMs}ms.`);
  });
  for (let attempt = 1; ; attempt += 1) {
    try { return await source.connect(); }
    catch (error) {
      const delayMs = retryDelays[attempt - 1];
      if (delayMs === undefined || !isTransientConnectionError(error)) throw error;
      onRetry({ attempt, nextAttempt: attempt + 1, delayMs });
      await wait(delayMs);
    }
  }
}
