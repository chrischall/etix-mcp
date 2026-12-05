// Every `x-release-please-version` marker in src/ must match package.json —
// the release-please drift guard from the mcp-utils /test kit.
import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { versionSyncTest } from '@chrischall/mcp-utils/test';
import { ROOT } from './bundle-tools.js';

describe('version sync', () => {
  it('every `x-release-please-version` annotation matches package.json', () => {
    expect(versionSyncTest({ srcDir: join(ROOT, 'src'), pkgPath: join(ROOT, 'package.json') })).toEqual([]);
  });
});
