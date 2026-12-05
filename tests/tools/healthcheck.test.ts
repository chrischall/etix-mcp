import { describe, it, expect, vi, afterAll } from 'vitest';
import { BotWallError, EtixClient } from '../../src/client.js';
import type { EtixTransport } from '../../src/transport.js';
import { registerHealthcheckTools } from '../../src/tools/healthcheck.js';
import { classifyBridgeError } from '@chrischall/mcp-utils/fetchproxy';
import type { BridgeProbeResult, BridgeStatus } from '../../src/transport.js';
import { createTestHarness, parseToolResult } from '../helpers.js';

/** Snake-cased projection the fetchproxy probe returns as `probeResult.bridge`. */
const BRIDGE = {
  role: 'host' as const,
  port: 37149,
  server_version: '0.1.0',
  fetch_timeout_ms: 30_000,
  last_success_at: null,
  last_failure_at: null,
  last_failure_reason: null,
  consecutive_failures: 0,
} as BridgeProbeResult['bridge'];

/** camelCased `BridgeHealth` the shared tool reads for `last_extension_message_at`. */
const STATUS = { lastExtensionMessageAt: 1_700_000_000_000 } as unknown as BridgeStatus;

/** Faithfully reproduce the real client.runProbe contract: run the probe
 *  fn, time it, classify any throw, and project a snake-cased bridge. */
function stubClient(fetchHtml: ReturnType<typeof vi.fn>): EtixClient {
  const runProbe = vi
    .fn()
    .mockImplementation(
      async (
        fn: (p: string) => Promise<unknown>,
        path: string
      ): Promise<BridgeProbeResult> => {
        const start = Date.now();
        try {
          await fn(path);
          return { ok: true, elapsed_ms: Date.now() - start, bridge: BRIDGE };
        } catch (e) {
          const kind = classifyBridgeError(e);
          return {
            ok: false,
            elapsed_ms: Date.now() - start,
            bridge: BRIDGE,
            error: { kind, message: (e as Error).message },
          } as BridgeProbeResult;
        }
      }
    );
  const bridgeStatus = vi.fn().mockReturnValue(STATUS);
  return { fetchHtml, runProbe, bridgeStatus } as unknown as EtixClient;
}

let harness: Awaited<ReturnType<typeof createTestHarness>>;
afterAll(async () => {
  if (harness) await harness.close();
});

describe('etix_healthcheck', () => {
  it('reports ok with bridge diagnostics on a successful probe', async () => {
    const fetchHtml = vi.fn().mockResolvedValue('User-agent: *');
    harness = await createTestHarness((server) =>
      registerHealthcheckTools(server, stubClient(fetchHtml))
    );
    const res = await harness.callTool('etix_healthcheck', {});
    const data = parseToolResult<any>(res);
    expect(fetchHtml).toHaveBeenCalledWith('/robots.txt');
    expect(data.ok).toBe(true);
    expect(data.bridge.role).toBe('host');
    // Shared tool additionally surfaces the extension-liveness counter.
    expect(data.bridge.last_extension_message_at).toBe(1_700_000_000_000);
    expect(data.probe.url).toBe('https://www.etix.com/robots.txt');
    expect(data.probe.body_length).toBe('User-agent: *'.length);
    expect(data.hint).toMatch(/DataDome/);
  });

  it('reports a failure with an actionable hint when the probe throws', async () => {
    const fetchHtml = vi.fn().mockRejectedValue(new Error('no etix.com tab'));
    const h = await createTestHarness((server) =>
      registerHealthcheckTools(server, stubClient(fetchHtml))
    );
    const res = await h.callTool('etix_healthcheck', {});
    const data = parseToolResult<any>(res);
    expect(data.ok).toBe(false);
    expect(data.error).toBeDefined();
    expect(data.hint.length).toBeGreaterThan(0);
    await h.close();
  });

  it('classifies a DataDome bot-wall on the probe as kind=bot_wall with clear copy', async () => {
    const fetchHtml = vi
      .fn()
      .mockRejectedValue(new BotWallError('/robots.txt', undefined, { vendor: 'DataDome' }));
    const h = await createTestHarness((server) =>
      registerHealthcheckTools(server, stubClient(fetchHtml))
    );
    const res = await h.callTool('etix_healthcheck', {});
    const data = parseToolResult<any>(res);
    expect(data.ok).toBe(false);
    expect(data.error.kind).toBe('bot_wall');
    expect(data.hint).toMatch(/DataDome/);
    await h.close();
  });

  it('classifies a 403 DataDome challenge on the probe as kind=bot_wall', async () => {
    // Real EtixClient over a transport that answers the probe with the 403
    // captcha page DataDome serves a tab that lost clearance.
    const transport = {
      fetch: vi.fn().mockResolvedValue({
        status: 403,
        url: 'https://www.etix.com/robots.txt',
        body:
          "<html><body><script>var dd={'host':'geo.captcha-delivery.com'}</script></body></html>",
      }),
    } as unknown as EtixTransport;
    const real = new EtixClient({ transport });
    const fetchHtml = vi.fn((p: string) => real.fetchHtml(p));
    const h = await createTestHarness((server) =>
      registerHealthcheckTools(server, stubClient(fetchHtml))
    );
    const res = await h.callTool('etix_healthcheck', {});
    const data = parseToolResult<any>(res);
    expect(data.ok).toBe(false);
    expect(data.error.kind).toBe('bot_wall');
    expect(data.hint).toMatch(/DataDome/);
    await h.close();
  });

  it('surfaces the bot-wall vendor and retry-after into error.detail', async () => {
    const fetchHtml = vi
      .fn()
      .mockRejectedValue(new BotWallError('/robots.txt', 45, { vendor: 'DataDome' }));
    const h = await createTestHarness((server) =>
      registerHealthcheckTools(server, stubClient(fetchHtml))
    );
    const res = await h.callTool('etix_healthcheck', {});
    const data = parseToolResult<any>(res);
    expect(data.error.kind).toBe('bot_wall');
    // Structured diagnostics belong in error.detail, not baked into the hint.
    expect(data.error.detail).toEqual({ vendor: 'DataDome', retry_after_seconds: 45 });
    await h.close();
  });
});
