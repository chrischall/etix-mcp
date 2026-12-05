// Transport-agnostic interface for the bridge that relays Etix fetches
// through the user's real browser session.
//
// The default implementation in src/transport-fetchproxy.ts is mcp-utils'
// `createFetchproxyTransport`. Etix puts its consumer site behind a DataDome
// interstitial that a server-side fetch can't clear, so every request rides
// the user's signed-in, already-cleared etix.com tab.
//
// EtixClient (src/client.ts) accepts any EtixTransport. Error mapping
// (non-2xx, bot-wall interstitial) lives on the client, not the transport —
// every implementation only has to round-trip the request and return a
// {status, body, url} triple. The shapes are mcp-utils' own; EtixTransport is
// the slice of `FetchproxyTransport` the client uses.
import type {
  FetchproxyFetchInit,
  FetchproxyFetchResult,
  FetchproxyTransport,
} from '@chrischall/mcp-utils/fetchproxy';

export type FetchInit = FetchproxyFetchInit;
export type FetchResult = FetchproxyFetchResult;
export type BridgeStatus = ReturnType<FetchproxyTransport['status']>;
export type { BridgeProbeResult } from '@chrischall/mcp-utils/fetchproxy';

export type EtixTransport = Pick<
  FetchproxyTransport,
  'start' | 'close' | 'fetch' | 'runProbe' | 'status'
>;
