// The etix.com bridge transport: a thin call to @chrischall/mcp-utils'
// `createFetchproxyTransport`, which owns the FetchproxyServer construction,
// the start/close/status lifecycle, the fetch/runProbe verb adapters, the
// startup banner (`logListening`) and the ETIX_DEBUG per-request logging
// (`debugEnvVar`, parsed with the fleet truthy rules, so `true`/`yes` work and
// an unexpanded `${user_config.debug}` stays off). The returned object
// structurally satisfies `EtixTransport` — no delegating wrapper class.
//
// The port is forwarded only when set (ETIX_WS_PORT). Left unset,
// @fetchproxy/server applies `FETCHPROXY_WS_PORT ?? 37149`: the whole
// fetchproxy fleet binds that one concentrator port, which the ContextMint
// Bridge extension dials.

import { createFetchproxyTransport } from '@chrischall/mcp-utils/fetchproxy';
import type { EtixTransport } from './transport.js';

export interface EtixTransportOptions {
  /** Explicit bridge port; omit to let FETCHPROXY_WS_PORT ?? 37149 apply. */
  port?: number;
  /** MCP server version. Should match package.json + the banner in index.ts. */
  version: string;
  /** Per-request timeout in ms. Omit to use the server's 30s default. */
  fetchTimeoutMs?: number;
}

/**
 * Build the etix.com bridge transport. Construction is cheap; the port binds
 * on `start()`.
 */
export function createEtixTransport(opts: EtixTransportOptions): EtixTransport {
  return createFetchproxyTransport({
    ...(opts.port !== undefined ? { port: opts.port } : {}),
    serverName: 'etix-mcp',
    version: opts.version,
    // Canonical `[etix-mcp:bridge] listening on …` startup banner (stderr).
    logListening: true,
    debugEnvVar: 'ETIX_DEBUG',
    // Subdomains of etix.com (www, api, cdn, etc.) match automatically.
    domains: ['etix.com'],
    // The verb adapters apply subdomain 'www' per call unless overridden.
    defaultSubdomain: 'www',
    ...(opts.fetchTimeoutMs !== undefined ? { fetchTimeoutMs: opts.fetchTimeoutMs } : {}),
  });
}
