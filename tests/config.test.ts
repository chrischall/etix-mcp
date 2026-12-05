import { describe, it, expect } from 'vitest';
import { bridgePort } from '../src/config.js';

// fleet-audit#430: ETIX_WS_PORT used to go through a bare Number(), so junk
// became NaN (or an out-of-range port) and failed at listen() with an opaque
// RangeError, while the banner printed "NaN".
//
// The port is left undefined when ETIX_WS_PORT is unset or junk, so
// @fetchproxy/server applies its own `FETCHPROXY_WS_PORT ?? 37149` default.
// A hard-coded 37149 fallback here used to defeat FETCHPROXY_WS_PORT.
describe('bridgePort', () => {
  it('is undefined when ETIX_WS_PORT is unset, so FETCHPROXY_WS_PORT can apply', () => {
    expect(bridgePort({})).toBeUndefined();
    expect(bridgePort({ FETCHPROXY_WS_PORT: '40000' })).toBeUndefined();
  });

  it('reads a valid ETIX_WS_PORT', () => {
    expect(bridgePort({ ETIX_WS_PORT: '47149' })).toBe(47149);
  });

  it.each(['abc', '0', '70000', '1.5', '0x10', '${ETIX_WS_PORT}'])(
    'ignores junk %j instead of becoming NaN',
    (raw) => {
      expect(bridgePort({ ETIX_WS_PORT: raw })).toBeUndefined();
    }
  );
});
