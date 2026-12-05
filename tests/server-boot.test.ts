// Server-boot smoke test: spawn the REAL built artifact the way a host would
// and drive the JSON-RPC handshake over stdio. The `.mcpb` ships NO
// node_modules (esbuild inlines everything into dist/bundle.js), so an eager
// import of an external/optional dep would crash before `initialize`; the kit
// boots the bundle alone in a temp dir to catch exactly that. The npm bin IS
// the bundle here, so the "with node_modules" boot covers the npx path too.
import { defineServerBootSuite } from '@chrischall/mcp-utils/test';
import { ROOT, TEST_ENV } from './bundle-tools.js';

defineServerBootSuite({
  root: ROOT,
  bin: 'dist/bundle.js',
  minTools: 5,
  mustInclude: ['etix_search', 'etix_get_event', 'etix_get_venue', 'etix_find_location', 'etix_healthcheck'],
  env: TEST_ENV,
});
