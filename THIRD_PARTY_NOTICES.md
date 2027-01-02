# Third-party notices

The browser runtime in `runtime/` is redistributed from Cognizant AI Labs' [agentic-web starter runtime](https://github.com/cognizant-ai-labs/agentic-web/tree/e6dff3da8360aa374c775ca04c8e79b584e14475/skills/agentify-website/runtime) (pinned commit e6dff3da8360aa374c775ca04c8e79b584e14475), which upstream documents as a modified copy of [nsDeploy](https://github.com/cognizant-ai-lab/nsdeploy) commit 53a787c. Upstream credits, README, generated assets, notices in source, and full Apache License 2.0 are preserved in that directory. Original upstream source files and bundled components remain under their applicable terms.

SceneRelay modified runtime/index.js, runtime/engine.js, runtime/runner.js and runtime/ui.js for local site integration, credential routing, validated structured forms, bounded model tool calls and grounded snapshot selection. All other runtime contents match that upstream revision after normalizing line endings. Modified files are marked in their header. The bundled generated runtime is unchanged; its embedded notices are retained.

## Public Earth imagery

NASA Scientific Visualization Studio, Blue Marble 2015, a Suomi NPP/VIIRS global mosaic dated October 14, 2015. Credits Amy Moran and Jesse Allen, NASA SVS. See GLOBE-SOURCE.md for exact NASA sources (4096 x 2048 and fallback texture), public-domain policy and decorative use. No agency endorsement is implied.

## Public data references

- GeoNames reference coordinates for Odisha, Bhubaneswar and Jamnagar; GeoNames datasets are CC BY, https://www.geonames.org/export/. Each exact reference is linked in board-search-routing.js.
- NASA Earthdata CMR and Copernicus Data Space STAC: checked-in public catalog metadata is credited with its source query, timestamp and record IDs. See README and fixtures/inventory-refresh-source.json.
- Open-Meteo public place lookup is credited in README.
- QuakeShield Desk is an external independently published agent network. Its source is not copied into this repository, and use does not imply endorsement.
- Rayo is visual interaction inspiration, not copied project code.

Original SceneRelay files are not offered under a new public-use license. Public repository visibility does not itself grant a license beyond the applicable service terms and third-party source licenses.

- React Bits by David Haz (MIT + Commons Clause): integrated exact LaserFlow shader and palette; the other two effects remain visual inspiration only. Full upstream license and pin: vendor/react-bits-laserflow/LICENSE.md and SOURCE.md. See DESIGN_SOURCE_AUDIT.md for exact links and implementation differences.


## Agent Customs (feature branch)
Copyright 2026 Monty Bagati. Apache License 2.0. Pinned v1.5.4 / `380df21eaaccf19eec3a00e84c6520eeee08622e`. The integrated source files are unchanged except attribution headers; original digests and complete upstream license are in `vendor/agent-customs/NOTICE.txt` and `LICENSE.md`. SceneRelay-specific policy is `customs-integration.js`; native runtime adaptations are identified in `AGENT_CUSTOMS_AUDIT.md`. No endorsement implied.

## GeoTIFF.js browser decoder (Earth Change Lab research branch)
Pinned official npm GeoTIFF.js 2.1.3 MIT browser distribution, SHA-256 cb5c9731bfee1f8bff1728e54e4436ada81ea3258b178a3d6603c61b58d99e6c. Source https://github.com/geotiffjs/geotiff.js/tree/v2.1.3 ; package https://registry.npmjs.org/geotiff/-/geotiff-2.1.3.tgz ; npm SHA512 integrity: PT6uoF5a1+kbC3tHmZSUsLHBp2QJlHasxxxxPW47QIY1VBKpFB+FcDvX+MxER6UzgLQZ0xDzJ9s48B9JbOCTqA==. The unchanged UMD is locally vendored (no external script or worker CDN). Original component and all bundled dependency notices plus source-map provenance are preserved in vendor/geotiff-2.1.3/notices/. The decoder is invoked only with bounded, same public Collection 1 bucket reads after user approval; no install scripts.

## Sentinel analysis and exploratory references
Contains modified Copernicus Sentinel data (2026 and selected acquisition years). Source legal notice https://sentinels.copernicus.eu/documents/247904/690755/Sentinel_Data_Legal_Notice ; AWS Earth Search https://registry.opendata.aws/sentinel-2-l2a-cogs/ .
Exact captured SEN2SR visual estimates: ESAOpenSR official code commit ffb97ea32e4f1596843eb44215a2fc4e164fa718 (CC0-1.0) https://github.com/ESAOpenSR/SEN2SR/blob/ffb97ea32e4f1596843eb44215a2fc4e164fa718/LICENSE ; publisher model revision 469e9b3a049f9320ba66b3a39b9655dbd31480b3 (CC0) https://huggingface.co/tacofoundation/SEN2SR . No code/weights distributed; SPAN-derived upstream architecture Apache-2.0 credit, Wan et al., CVPR-W 2024. Exact derived PNGs are visual estimates only. Full data/model provenance in earth-change/sr-preview/benchmark-evidence.json.
Reference aggregate evidence: Wieland et al. (2023), S1S2-Water DOI https://doi.org/10.5281/zenodo.11278238 ; Radiant Earth Foundation (2022), LandCoverNet Asia v1.0 DOI https://doi.org/10.34911/rdnt.63fxe5 . Both CC BY 4.0; derived confusion aggregate metrics with source attribution. No original benchmark rasters distributed in the release. TESSERA annual datasets and worker are not shipped.