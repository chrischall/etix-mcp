// The served `tools/list` of the BUILT bundle — what a host sees, healthcheck
// included — read once per test file through the mcp-utils /test boot kit.
import { join } from 'node:path';
import { listBundleTools, type ListedTool } from '@chrischall/mcp-utils/test';

export const ROOT = join(import.meta.dirname, '..');

/** A throwaway port so a test boot never shares a bridge with a real fleet server. */
export const TEST_ENV = { ETIX_WS_PORT: '47149' };

export function bundleTools(): Promise<ListedTool[]> {
  return listBundleTools({ root: ROOT, env: TEST_ENV });
}
