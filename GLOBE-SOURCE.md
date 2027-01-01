# Decorative Earth globe source
- Texture: NASA Scientific Visualization Studio, Blue Marble 2015 (October 14, 2015 Suomi NPP VIIRS global mosaic), NASA lists the original 1024 × 512 flat-map JPEG. The locally retrieved copy is 1000 × 500, 156,902 bytes (verified in browser).
- Source page: https://science.nasa.gov/svs/blue-marble-2015/
- Source JPEG: https://assets.science.nasa.gov/content/dam/science/cds/svs/a030000/a030700/a030763/global_vir_2015287_mosaic_sm_print.jpg
- Credits on source: Amy Moran and Jesse Allen; NASA SVS, Suomi NPP/VIIRS.
- Public domain unless otherwise noted: https://science.nasa.gov/svs/svs-faq/ ; NASA media guidelines https://www.nasa.gov/nasa-brand-center/images-and-media/. This specific source has no indicated third-party copyright. No NASA logos or implied endorsement.
- Render: local original orthographic projection and artistic lighting. Decorative archive imagery only, not live imagery, current clouds, orbital position, or an image of a catalogue result. No texture request leaves the local browser.
## High-resolution update
- NASA lists 10800 × 5400 TIFF; verified HTTP 200 and 93,668,452 bytes. We use NASA's official dynamic-image 4096 × 2048 JPEG derivative, 1,210,837 bytes, not an upscaled copy. URL: https://assets.science.nasa.gov/dynamicimage/assets/science/cds/svs/a030000/a030700/a030763/global_vir_2015287_mosaic_sm.tif?w=4096&h=2048&fit=clip
- Renderer: local low-power WebGL one draw call (30fps target, effective DPR 1.5–2), mipmapped texture and capped 720px drawing buffer; bounded CPU fallback max330px at 16fps with 2048px texture sample. No runtime external access. The actual globe on a desktop hero is a few hundred pixels, not an 8K framebuffer. Browser proof distinguishes input texture from effective render resolution.
