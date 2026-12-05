import { describe, it, expect, beforeAll } from 'vitest';
import { annotationProblems, type ListedTool } from '@chrischall/mcp-utils/test';
import { bundleTools } from './bundle-tools.js';

/**
 * The fleet annotation rules, read off the SERVED `tools/list` so a new tool
 * cannot slip past them. Etix is read-only today (buying tickets is out of
 * scope); the kit pins that the day a write arrives it declares
 * destructiveHint, and that no read claims otherwise.
 */
let tools: ListedTool[];
beforeAll(async () => {
  tools = await bundleTools();
}, 180_000);

describe('every tool declares what it does', () => {
  it('passes the fleet annotation rules', () => {
    expect(annotationProblems(tools)).toEqual([]);
  });

  it('marks every tool open-world (each one reaches etix.com through the bridge)', () => {
    const closed = tools.filter((t) => t.annotations?.openWorldHint !== true).map((t) => t.name);
    expect(closed).toEqual([]);
  });
});
