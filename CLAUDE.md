# CLAUDE.md — etix-mcp

Guidance for Claude working in this repo.

## TL;DR

Etix consumer event-discovery MCP. Default and only transport: localhost WebSocket via [`@fetchproxy/server`](https://github.com/chrischall/fetchproxy) — the companion browser extension is installed separately, not embedded. That extension is ContextMint Bridge ([nullnet-app/contextmint-bridge](https://github.com/nullnet-app/contextmint-bridge)) — the fetchproxy extension renamed and moved to the same maintainer's nullnet-app org, as [fetchproxy's README](https://github.com/chrischall/fetchproxy#extension) states; releases ship a `.sha256` beside each zip. Every HTTP call to etix.com is dispatched through the user's signed-in browser tab, so it rides their existing, DataDome-cleared session. No Etix account is required (public discovery data).

This is a "Pattern A" fetchproxy MCP (every call rides through fetchproxy), not "Pattern B" (one bootstrap call then direct fetch). Etix's DataDome wall challenges any server-side fetch, so in-session routing has to be per-call.

## Why fetchproxy (not a direct API)

Etix has two APIs, neither a clean server-side consumer API:

- **`api.etix.com/v3`** — documented OpenAPI REST API, but **OAuth2 password-grant with venue/box-office credentials** on every endpoint (a *seller* API). Out of scope.
- **`www.etix.com/ticket/api/online/*`** — the consumer browse API, **DataDome bot-walled** server-side. Only returns data from an already-cleared browser session.

Full endpoint notes + verified shapes: [`docs/ETIX-API.md`](docs/ETIX-API.md).

## Tool surface

| Tool | File | Endpoint(s) | Kind |
| --- | --- | --- | --- |
| `etix_search` | `tools/search.ts` | `GET /ticket/api/online/search/suggest?keywords=…` → JSON (venues/events/performers) | read |
| `etix_get_event` | `tools/event.ts` | `GET /ticket/p/<id>` SSR HTML → schema.org JSON-LD Event + dataLayer + og:image | read |
| `etix_get_venue` | `tools/venue.ts` | `GET /ticket/v/<id>` SSR HTML → header Place microdata + `.row.performance` MusicEvent rows + dataLayer | read |
| `etix_find_location` | `tools/location.ts` | `POST /ticket/api/online/geolocation/search` `{cityOrPostalCode, country}` → coords | read |
| `etix_healthcheck` | `tools/healthcheck.ts` | `GET /robots.txt` round-trip through fetchproxy + bridge status | read |

All tools are **read-only** — there are no write/mutating tools (buying tickets is a financial action and out of scope), so none are `confirm`-gated.

## Architecture

```
src/
  index.ts              # entry — builds the bridge (createEtixTransport), EtixClient,
                        #   registers tool groups, connects stdio transport
  version.ts            # single VERSION source (x-release-please-version marker)
  config.ts             # bridgePort() (ETIX_WS_PORT via readPortEnv; undefined when unset)
  transport.ts          # EtixTransport = the slice of mcp-utils' FetchproxyTransport the client uses
  transport-fetchproxy.ts # thin factory over @chrischall/mcp-utils/fetchproxy:
                        #   createEtixTransport(): createFetchproxyTransport with debugEnvVar ETIX_DEBUG
  client.ts             # EtixClient.fetchHtml / fetchJson / postJson
                        #   + DataDome bot-wall detection (classifyBotWall → BotWallError)
  parse.ts              # parseSuggest / parseEventDetail / parseVenueDetail
                        #   (JSON-LD + dataLayer + schema.org microdata)
  mcp.ts                # minifiedResult re-export
  tools/*.ts            # one registerXxxTools per tool
```

- **Shared port `37149`.** The whole fetchproxy fleet binds the same concentrator port; the ContextMint Bridge extension dials it. The port is passed only when `ETIX_WS_PORT` is set; otherwise `@fetchproxy/server` applies `FETCHPROXY_WS_PORT ?? 37149`.
- **Bot-wall handling.** `classifyBotWall` catches the DataDome interstitial (`captcha-delivery` marker, size-guarded). The client raises a typed `BotWallError` with a "reload your etix.com tab" hint instead of feeding a captcha page to a parser.
- **The bundle defines ws's `WS_NO_BUFFER_UTIL` / `WS_NO_UTF_8_VALIDATE` away** so the fleet env lint (which scans `dist/`) sees only keys the server honours: the optional native addons are never installed beside the bundle, so they can never load. The honoured keys — `ETIX_WS_PORT`, `ETIX_DEBUG`, `FETCHPROXY_WS_PORT`, `FETCHPROXY_WS_HOST`, `FETCHPROXY_IDENTITY_DIR` — are declared in manifest.json and server.json, pinned by `tests/manifest.test.ts`.
- **Parsers verified against real bytes.** Selectors + JSON-LD/dataLayer field names were diffed against the live DOM (venue 17987, performance 39004863), not guessed. Fixtures under `tests/fixtures/` mirror the real structure (secrets stripped).

## Conventions

- **TDD.** Failing test → minimal code → green. `npm test` (vitest) must stay green.
- **Results** via `minifiedResult(data)`; errors via typed `Error` subclasses (`BotWallError`) with actionable hints.
- **Versioning, version-carrying files and the server.json description cap:** see `docs/fleet-conventions.md` in [`chrischall/workflows`](https://github.com/chrischall/workflows).
- **Contract tests use the mcp-utils `/test` kit.** `tests/server-boot.test.ts` (`defineServerBootSuite`) boots the real `dist/bundle.js` with and without `node_modules`; the annotation, `_meta.mint`, manifest-roster, packaging and release-file tests read the built bundle's `tools/list` via `listBundleTools`, building it first when `dist/` is missing.
- **Typecheck covers tests:** `npm run typecheck` uses `tsconfig.test.json` (the mcp-utils test preset). Skill boilerplate (setup, context groups) is generated: `npm run skills:check`, or `npx mcp-utils-skill-sections --write` after a manifest/mint change.

## Setup / publishing

See [skills/etix/SKILL.md](skills/etix/SKILL.md). Public npm package `etix-mcp` (provenance publish), MCP registry `io.github.chrischall/etix-mcp`, `.mcpb` bundle + ClawHub skill on release.

<!-- pr-workflow:v3 -->
## Pull requests & release notes

Fleet policy — Conventional-Commit PR titles, labels, the auto-review /
auto-merge ladder, auto-review follow-up issues, PR timing, and release PRs —
lives in `~/.claude/CLAUDE.md`. Don't restate it here; the copies drifted.

Shared technical conventions (publishing, bundling, versioning guards,
write-verification, transport archetypes, testing traps) live in
[`chrischall/workflows`](https://github.com/chrischall/workflows):
`docs/fleet-conventions.md`, plus `README.md` for the CI pipeline contract.

