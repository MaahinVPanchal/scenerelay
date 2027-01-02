# SceneRelay

**A portable Earth-observation workspace for the Open Agentic Web Challenge.**

SceneRelay helps researchers, students, and local planners find potentially useful satellite observations, understand what the catalog actually reports, and prepare a reproducible observation plan. It brings together discoverable website agents, user-controlled inference, public catalog metadata, and explicit review of external actions.

The problem is fragmented observation discovery: dates, locations, sensors, cloud cover and independent environmental context are spread across separate systems. SceneRelay keeps the ordinary website useful without an AI key, then gives the same browser workspace a native portable agent network.

## Project status

- **Public website:** https://scenerelay.vercel.app/ (production SceneRelay release).
- **This source:** the deployed production workspace includes the reviewed Agent Customs security integration, observation board, geographic search, native interactive forms, 4K decorative globe, and licensed LaserFlow shader.
- Created independently for the [Cognizant Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/). The [official rules](https://cognizant-agenticweb.devpost.com/rules) govern submission; deadline 11 January 2027, 16:00 UTC (21:30 IST).
- This is a research-oriented metadata planning and bounded satellite analysis prototype, not an official NASA, ESA, Cognizant or NANDA product.

## What works

| Workflow | Behavior |
| --- | --- |
| Observation board | 15 actual December 2026 Ahmedabad catalog records with source, sensing timestamp, mission and cloud value where known. Filters use the local snapshot, so no inference key is required. |
| Geographic search | Searches for other places open a separate live research scope. Odisha and Jamnagar provide verified GeoNames public reference candidates; choose the exact location, dates, radius and cloud threshold. Unknown places can be resolved explicitly through Open-Meteo or manual public coordinates. |
| Live catalogs | With visitor approval, request public Copernicus STAC Sentinel-2 L2A and NASA CMR HLS Landsat metadata. Bounded retrieval; no download or claim of image analysis. |
| Ordinary interaction + CRUSE | Ask about cloud-free Ahmedabad observations, then select a numbered result in natural language. A native site-authored CRUSE form is bound to the exact scene ID. Choose a purpose and confirm to receive a local observation-plan receipt with a public source link. |
| Portable agent network | Published manifest and resolved Neuro SAN network, interpreted by the local browser runtime with site actions and visitor-selected model. |
| Independent agent collaboration | Discover QuakeShield Desk's manifest/network and call its advertised read-only environmental action via its origin-checked ActionBridge, only after separate opt-in. Peer discovery/transport is independent of commercial LLM inference. |
| BYOK | Visitor-owned Nebius, Otari or OpenRouter credentials through the browser model settings. No server credential or shared project key. |

## Website analytics

Production uses Vercel Web Analytics for aggregate browser page views and visitors. The HTML integration runs only on the public production host, excludes framed and local visits, respects Global Privacy Control and Do Not Track, and removes URL query parameters and fragments before reporting. No custom events, chat prompts, research inputs, peer calls, or BYOK credentials are collected by this integration.

## Security & interoperability

This branch integrates [Agent Customs v1.5.4](https://github.com/montbaga/agent-customs/releases/tag/v1.5.4) by Monty Bagati. The reviewed local modules are based on commit `380df21eaaccf19eec3a00e84c6520eeee08622e`, with source hashes and Apache-2.0 notice in `vendor/agent-customs/NOTICE.txt`. No CDN, npm install, vault or semantic judge is used. The guard checks the exact compiled partner network and quarantines suspicious replies; a secondary explicit visitor review is required even if the rules clear it. The only allowed peer action remains the QuakeShield current air-quality read with the approved coarse coordinates and no private context. Signed recalls are fetched from Agent Customs without cookies/referrer after consent, verified against the pinned public key; a failed signature/unavailable list fails closed. A verified list is cached for the page session (signature is not proof of freshness). No model tokens spent by the deterministic guard. Rules may miss attacks or reject honest inputs. CLEARED never means certified secure. Public peer catalogs/bridge code can change independently; exact scope/action/bridge restrictions, rule checks and explicit approval remain important. The guard is not a guarantee against all peer-origin network activity. Source details: [`AGENT_CUSTOMS_AUDIT.md`](AGENT_CUSTOMS_AUDIT.md).

**Prior independently signed inspection receipt (version-specific):** [Agent Customs signed certificate (JSON)](https://montbaga.github.io/agent-customs/receipts/scenerelay.vercel.app/scene_network.json) · [AgentFacts](https://montbaga.github.io/agent-customs/receipts/scenerelay.vercel.app/scene_network.agentfacts.json) · [Inspect the public network](https://montbaga.github.io/agent-customs/?inspect=https%3A%2F%2Fscenerelay.vercel.app%2Fscene_network) · [Portable network](https://scenerelay.vercel.app/scene_network.network.json). The ES256-signed receipt covers network fingerprint `9c94bbf0eaac57fb75d317bcc1a738fb3739d79473dee99d02d91bee34516e61` and records a point-in-time inspection on 1 January 2027, expiring 5 February 2027. The consent-boundary release changes the network fingerprint; this prior receipt must not be treated as clearance of the new version. Use the inspector to verify the current version and obtain a refreshed signed receipt. It is not a guarantee of safety, official NASA affiliation, or endorsement of the entire website.

**Consent boundary hardening:** Native partner prompts use a fixed, bounded public-coordinate template; the runtime and consent UI refuse requests exceeding 140 characters rather than truncating them. The direct bridge still accepts exactly one reviewed read-only action with empty private context. No downstream partner delegation is allowed by the SceneRelay runtime. AgentGuard independently audits the declared peer graph; its depth-2 crawl can discover peers declared by QuakeShield but does not execute them.

## Run locally

Requires Node.js 22 or newer. No npm install, external database, cloud account or server-side key.

```sh
git clone https://github.com/MaahinVPanchal/scenerelay.git
cd scenerelay
npm test
npm start
```

Open http://127.0.0.1:8094/. To choose another port:

```sh
node serve.mjs 8095
```

Serve over HTTP locally (don't open index.html as a file). The local development server is bound to loopback only and returns CORS headers for the public artifacts.

## Try it

### 1. Start without a model

Search **cloud-free** on the Ahmedabad observation board. The bounded snapshot contains four Sentinel-2 observations reporting 0% scene cloud and five NASA HLS entries whose cloud percentage is unknown. Unknown values are not zero.

Search **Jamnagar**, select Jamnagar city, Gujarat (rather than namesake district or Bihar village), set dates, radius and maximum reported scene cloud, review the scope, then approve the catalog read. Search **Odisha** to see state and Bhubaneswar reference points. A state reference point covers a local radius, not an entire state. The misspelling **odishna** offers an explicit correction.

### 2. Use a visitor-owned model (recommended for native agent testing)

Go to **Ask / Native assistant**, open model settings, select **Set up Nebius**, and enter your own scoped token with:

- Router: `https://api.tokenfactory.nebius.com/v1/`
- Model: `Qwen/Qwen3-30B-A3B-Instruct-2507`

Save and start; verify the active provider/model badge before sending. Model availability, pricing and credentials are the user's provider responsibility. Otari and OpenRouter are preserved alternatives but are not silent fallbacks. A mismatched provider/key configuration is rejected.

Never paste an API key into chat, a file, a screenshot, a public issue or Git history. Keys are used by the browser runtime with the chosen inference router, not given to the external peer. Use a separate browser profile for testing; localhost ports do not reliably isolate cookies.

### 3. Natural selection and interactive form

In Ask:

> Do you have cloud-free satellite observations for Ahmedabad?

Then:

> I will go with 3rd one

The site uses the currently offered list to resolve the exact scene. It rejects ambiguous or invalid selections. Choose a purpose in the interactive form, review the scene ID and confirm. The receipt is a local planning artifact, not an order, satellite acquisition, download or external write.

Explicit requests for an interactive observation-scope form are supported even without an LLM. The site-authored native CRUSE form stages a local draft only. It does not grant permission or submit data externally.

### 4. Independent peer read

Open the reviewed live scope and explicitly approve the separate peer read. The browser discovers QuakeShield's published network and its action bridge. The request carries only the coarse public location necessary for the read. It returns the peer's current environmental telemetry, if available. The peer's current air quality is not historical cloud cover or a satellite-scene quality measurement.

## Architecture and protocol

```text
Visitor browser
  |-- Human observation board + native chat/CRUSE
  |-- Shared local state, scope validation, consent, public source links
  |     |-- NASA CMR (data API)
  |     |-- Copernicus STAC (data API)
  |     +-- Open-Meteo / GeoNames (public place references)
  |-- Published portable Neuro SAN network + nsDeploy browser runtime
  |     +-- Visitor-selected BYOK inference provider
  +-- Independently published QuakeShield manifest/network
        +-- Origin-checked read-only ActionBridge (separate consent)
```

NASA and Copernicus are **data APIs, not agents**. The genuinely independent website-agent interaction is the network discovery and cross-origin ActionBridge read. That proof is deterministic and no-key; it does not claim that a model autonomously completed a third-party task.

SceneRelay implements Cognizant's native Open Agentic Web mechanism, including `nsdeploy-link/v1` metadata and browser-executed network data. Google's A2A Agent Cards/JSON-RPC are a separate optional standard and are **not implemented**. There is no hosted MCP facade, durable background execution or authenticated third-party write workflow.

### Public file entry points

| File | Purpose |
| --- | --- |
| [agent-manifest.json](agent-manifest.json) | Discovery, published network, action registry and closed peer policy |
| [scene_network.network.json](scene_network.network.json) | Resolved portable network with coordinator, tools and peer metadata |
| [agent-mcp.json](agent-mcp.json) | Explicitly documents unavailable hosted MCP facade |
| [bridge/action-bridge.html](bridge/action-bridge.html) | Public read-only ActionBridge entry point |
| [site-actions.js](site-actions.js) | Shared catalog/site actions and guarded scope |
| [peer-proof.js](peer-proof.js) | Independent peer discovery and read-only invocation |
| [inventory.js](inventory.js) / [observation-inventory.json](observation-inventory.json) | Grounded snapshot, selection and plan receipt |
| [scope.js](scope.js) / [scene-intake.js](scene-intake.js) | Validated location, date/radius/cloud bounds and native intake |
| [provider-binding.js](provider-binding.js) | Credential/router binding validation |
| [board-search-routing.js](board-search-routing.js) | Snapshot vs live scope search routing, verified public references |
| [page.js](page.js) / [layout-preview.js](layout-preview.js) | Human workspace and interactive board |
| [runtime/](runtime/) | Vendored and locally adapted Cognizant/nsDeploy browser runtime |
| [decorative-sphere.js](decorative-sphere.js) | Decorative archive Earth globe |

The interface uses original lightweight CSS/DOM analogues inspired by React Bits [StarBorder](https://reactbits.dev/animations/star-border), [Gooey Nav](https://reactbits.dev/c/components/gooey-nav), and [Laser Flow](https://reactbits.dev/c/animations/laser-flow?preset=ember&fog=0.5&color=ff5a1f). Semantic 3px star borders distinguish action families; Search and Send animate while consent actions remain static. The active nav follows native anchors, and the Ember board beam pauses offscreen. Reduced-motion preferences disable animation. The actual licensed React Bits LaserFlow shader and palette are integrated with a small original WebGL2 application wrapper; no React or Three.js dependency. The other two remain original analogues. See [Design source audit](DESIGN_SOURCE_AUDIT.md) for the official source review, license and exact implementation differences.

The 4K image is an archival NASA texture, rendered locally with a bounded low-power renderer and motion accessibility controls. It is not a live Earth view, current clouds or the actual image of any catalog scene.

## Verified behavior and tests

Run `npm test` on the public release branch for the existing 22 tests. The expanded Earth Change R6 evaluation suite (65 tests, including the original 22) is maintained on the separate local `test/earth-change-r6` branch; its new test modules and evidence fixture are intentionally not included here. Historical result: **15/15 unit/regression tests passed** on 1 January 2027, including scope bounds, dateline split, explicit consent, no-key/provider binding, cloud classification, native CRUSE data validation, exact public snapshot provenance, and numbered-scene selection.

Browser verification on the latest local implementation:

- Search/correction/selection: Odisha, odishna and Jamnagar, explicit candidate selection, reviewed scope and consent.
- Actual public Jamnagar catalog requests: Copernicus HTTP 200, 5 records; NASA CMR HTTP 200, 5 records. These were bounded metadata results, not guaranteed full matches. Requests used no Authorization header.
- Natural Ahmedabad query and third-scene selection through the native CRUSE flow; visitor-owned Nebius was also tested in the earlier functional implementation.
- Snapshot source filter, reset, navigation, empty-key Nebius setup, desktop/mobile layouts, and no horizontal overflow at 390 px.
- Earlier public V1 verified independent QuakeShield read; independent peer availability can change and must be reverified for the latest public release. Earlier local official Stage 1 scripted checker passed, with real-model conformance skipped. Re-run against this exact repository and final public deployment before submission.

The public catalog fixture in `fixtures/inventory-refresh-source.json` is retained only to verify the 15 checked-in public records against source responses. Local screenshots, session state, activity logs, private keys, and browser profiles are deliberately excluded.

For official interoperability validation see the [Cognizant conformance guide](https://github.com/cognizant-ai-labs/agentic-web/tree/main/conformance). A checker result does not replace the independent live peer read or prove real model functionality.

## Scope, safety and limitations

- Explicit approval before live catalog/peer reads. No hidden private-location geocoding; public place candidates are displayed for review.
- Cloud fraction is whole-scene metadata. AOI-level cloud, quality, image visual interpretation and suitability require further work. Missing metadata is unknown, not clear sky.
- Public provider responses and availability change. Failed calls remain visible as unavailable instead of producing fictional records.
- No image download, purchase, remote state mutation, user account database or application submission.
- Current implementation is a browser/local-state prototype rather than a hardened or certified security product. The user chooses and accepts their inference provider.

## Remaining before submission

- Verify the production release and retain public manifest, native runtime and independent consented peer evidence; recheck external service availability before submission.
- Run the official current conformance checker and separately retest real BYOK with a visitor-owned model.
- Add a usable geographic/radius map preview if helpful, without misleading image overlays; expand place resolution/coverage.
- Record the required Devpost demo and capture genuine screenshots after final deployment; prepare submission narrative, limitations, project links, and reviewer walkthrough.
- Verify the current official rules and deadline before submitting.

## Sources and acknowledgments

- [Cognizant challenge](https://cognizant-agenticweb.devpost.com/) · [MVP spec](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md) · [agentify-website](https://github.com/cognizant-ai-labs/agentic-web/tree/main/skills/agentify-website)
- [nsDeploy](https://github.com/cognizant-ai-lab/nsdeploy) · [ActionBridge](https://github.com/cognizant-ai-lab/nsdeploy/blob/main/docs/actions.md) · [CRUSE](https://github.com/cognizant-ai-lab/nsdeploy/blob/main/docs/cruse.md) · [Neuro SAN network reference](https://github.com/cognizant-ai-lab/neuro-san/blob/main/docs/agent_hocon_reference.md)
- [QuakeShield Desk manifest](https://ngominhtam1998.github.io/quakeshield-desk/agent-manifest.json) (independent peer; no implied partnership)
- [NASA Earthdata CMR API](https://cmr.earthdata.nasa.gov/search/site/docs/search/api.html) · [NASA HLS](https://hls.gsfc.nasa.gov/) · [Copernicus Data Space STAC](https://documentation.dataspace.copernicus.eu/APIs/STAC.html)
- [GeoNames](https://www.geonames.org/export/) (CC BY attribution for published reference coordinates) · [Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api)
- [Nebius Token Factory](https://docs.tokenfactory.nebius.com/) · [Otari](https://otari.ai/)
- [NASA Scientific Visualization Studio, Blue Marble 2015](https://science.nasa.gov/svs/blue-marble-2015/) — Amy Moran and Jesse Allen; see [GLOBE-SOURCE.md](GLOBE-SOURCE.md).
- [Rayo](https://akshit9162.github.io/rayo/) for visual board inspiration; SceneRelay is an independent implementation.
- [Project NANDA](https://projectnanda.org/) · [A2A specification](https://a2a-protocol.org/latest/specification/) for research context, not claims of implemented protocols.

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [runtime/LICENSE.txt](runtime/LICENSE.txt) for upstream attribution and terms. No new permissive license is granted for original SceneRelay code by this README.

## Earth Change Lab — R6 release candidate
The new native local CRUSE comparison flow reviews a public Indian city/point, two exact dates, index and 1/3/5 km square. The user explicitly approves the grid before bounded public Sentinel-2 Collection 1 L2A catalogue and range reads. The runtime requires same tile, calibrated native 10 m B02/B03/B04/B08, 20 m SCL nearest alignment and common valid mask. Real imagery, shared contrast, continuous index change, swipe, coverage and evidence links are computed without an LLM generating pixels. NDWI>0 and NDVI>0.3 are illustrative thresholds, not physical change or area classifications. Coverage and strict 24 MiB requested range cap can refuse any comparison, especially 3/5 km. The recorded exact Kankaria sample is explicitly marked and works without a model or remote source. SEN2SR matched visual estimates for four captured scenes only; not validated 2.5 m imagery or analysis inputs. Contains modified Copernicus Sentinel data 2026 and relevant selected acquisition years.

The public benchmark panel is descriptive aggregate evidence from DLR S1S2-Water (Wieland et al., CC BY 4.0; training split non-flood, L1C) and Radiant Earth LandCoverNet Asia v1.0 (CC BY 4.0; annual human-reviewed RF-assisted labels; actual calibrated C1 L2A comparison). Exact confusion counts disclose failure cases and reference limitations. No raw research archives, private screenshots, model weights or local annual worker are included. TESSERA annual local research is not deployed and no local service probe is made. See source references in the benchmark panel; the historical signed Agent Customs receipt does not cover this new network version.