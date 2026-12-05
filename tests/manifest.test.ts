import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  checkManifestRoster,
  checkPackaging,
  checkReleaseFiles,
  type ListedTool,
} from '@chrischall/mcp-utils/test';
import { ROOT, bundleTools } from './bundle-tools.js';

const readJson = (f: string) => JSON.parse(readFileSync(join(ROOT, f), 'utf8'));

/**
 * The env keys the server honours. `ETIX_WS_PORT` and `ETIX_DEBUG` are this
 * server's own (.env.example); `FETCHPROXY_WS_HOST`, `FETCHPROXY_WS_PORT` and
 * `FETCHPROXY_IDENTITY_DIR` are read by the bundled `@fetchproxy/server`
 * because etix never passes `host` / `identityDir`, and passes `port` only
 * when `ETIX_WS_PORT` is set.
 */
const ENV = ['ETIX_DEBUG', 'ETIX_WS_PORT', 'FETCHPROXY_IDENTITY_DIR', 'FETCHPROXY_WS_HOST', 'FETCHPROXY_WS_PORT'];

let tools: ListedTool[];
beforeAll(async () => {
  tools = await bundleTools();
}, 180_000);

describe('install surfaces match the server', () => {
  it('manifest.json tools[] lists exactly the served tools', () => {
    expect(checkManifestRoster({ root: ROOT, registered: tools })).toEqual([]);
  });

  it('package.json, plugin.json, .mcp.json, server.json and manifest.json pass the publish checks', () => {
    expect(checkPackaging({ root: ROOT })).toEqual([]);
  });

  it('every version-bearing file is registered with release-please', () => {
    expect(checkReleaseFiles({ root: ROOT, versionFiles: ['src/version.ts'] })).toEqual([]);
  });

  it('manifest.json passes every honoured env key, each from an optional user_config entry', () => {
    const m = readJson('manifest.json');
    const env = (m.server.mcp_config.env ?? {}) as Record<string, string>;
    expect(Object.keys(env).sort()).toEqual(ENV);
    for (const [key, value] of Object.entries(env)) {
      const ref = /^\$\{user_config\.([^}]+)\}$/.exec(value)?.[1];
      expect(ref, key).toBeDefined();
      expect(m.user_config?.[ref!]?.required, key).toBe(false);
    }
  });

  it('server.json declares every honoured env key as optional', () => {
    const vars = readJson('server.json').packages[0].environmentVariables as { name: string; isRequired: boolean }[];
    expect(vars.map((v) => v.name).sort()).toEqual(ENV);
    expect(vars.every((v) => v.isRequired === false)).toBe(true);
  });
});
