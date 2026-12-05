import { defineFleetConfig } from '@chrischall/mcp-utils/test/vitest';

// The fleet preset: excludes .claude/** (agent worktrees) and node_modules,
// and reports v8 coverage under `vitest run --coverage`.
export default defineFleetConfig({
  test: { coverage: { provider: 'v8', reporter: ['text', 'html'] } },
});
