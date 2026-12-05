/**
 * Context-group hints, published on each tool as `_meta.mint` (the mcp-host
 * context-groups contract), built by `@chrischall/mcp-utils/mint`.
 *
 * Etix is public event discovery: every read needs a keyword or an id the
 * person names, and there is nothing of theirs to list. So nothing here is
 * canonical and nothing declares a `subject` — a group's unprompted "what's
 * on?" fan-out has nothing to call. Every tool is in the `family` group.
 */
import { mintMeta } from '@chrischall/mcp-utils/mint';

export const familyMeta = mintMeta('family');
