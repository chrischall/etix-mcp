// Environment-derived configuration.
import { readPortEnv } from '@chrischall/mcp-utils';

/** The bridge port from `ETIX_WS_PORT`, via mcp-utils `readPortEnv`: an
 *  unexpanded `${…}` placeholder, non-integer or out-of-range value is ignored
 *  rather than becoming `NaN`. Unset (or junk) yields `undefined`, which is NOT
 *  forwarded, so `@fetchproxy/server` applies its own
 *  `FETCHPROXY_WS_PORT ?? 37149` default — the shared fleet port the
 *  ContextMint Bridge extension dials. */
export function bridgePort(env: NodeJS.ProcessEnv = process.env): number | undefined {
  return readPortEnv('ETIX_WS_PORT', undefined, { env });
}
