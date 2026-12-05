import { describe, it, expect, beforeAll } from 'vitest';
import { expectMintHintContract, mintHintReport, type ListedTool } from '@chrischall/mcp-utils/test';
import { bundleTools } from './bundle-tools.js';

/**
 * Context-group hints (`_meta.mint`, the mcp-host context-groups contract),
 * read off the SERVED `tools/list` so a new tool cannot skip the decision.
 *
 * Etix is public event discovery: every read needs a keyword or an id the
 * person names, and there is nothing of theirs to list (no account, no
 * children, no saved venues). So no tool can answer a group's "what's new /
 * due / on?" fan-out unprompted, and none is canonical — lookup hints only,
 * plus a non-canonical what's-on for a named venue's upcoming events.
 */
const EXPECTED_BY_INTENT: Record<string, string[]> = {
  lookup: ['etix_find_location', 'etix_get_event', 'etix_search'],
  'whats-on': ['etix_get_venue'],
};

let tools: ListedTool[];
beforeAll(async () => {
  tools = await bundleTools();
}, 180_000);

const mintOf = (name: string) =>
  (tools.find((t) => t.name === name)?._meta as { mint?: { aliases?: string[] } } | undefined)?.mint;

describe('_meta.mint on tools/list', () => {
  it('meets the host contract: family domain, no prefixed aliases, a hint on every tool', () => {
    expectMintHintContract(tools, { prefix: 'etix', domain: 'family' });
  });

  it('declares the intent table, so a new tool cannot skip the decision', () => {
    const { byIntent } = mintHintReport(tools, { prefix: 'etix' });
    const sorted = Object.fromEntries(Object.entries(byIntent).map(([k, v]) => [k, [...v].sort()]));
    expect(sorted).toEqual(EXPECTED_BY_INTENT);
  });

  it('marks nothing canonical: every read needs a keyword or id the person names', () => {
    expect(mintHintReport(tools, { prefix: 'etix' }).canonical).toEqual([]);
  });

  it('declares no subject: Etix has no listable subjects (no account, children or saved venues)', () => {
    const withSubject = tools.filter((t) => mintOf(t.name) && 'subject' in mintOf(t.name)!).map((t) => t.name);
    expect(withSubject).toEqual([]);
  });

  it('leaves the healthcheck unhinted (registered by mcp-utils; it joins no group)', () => {
    expect(tools.some((t) => t.name === 'etix_healthcheck')).toBe(true);
    expect(mintOf('etix_healthcheck')).toBeUndefined();
  });

  it('carries the words a person says about tickets and shows', () => {
    expect(mintOf('etix_search')?.aliases).toEqual(expect.arrayContaining(['tickets', 'concerts', 'shows']));
    expect(mintOf('etix_get_venue')?.aliases).toEqual(expect.arrayContaining(['venue', 'playing']));
  });
});
