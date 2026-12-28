# GeoPlugin & NISAR-TESSERA Companion Explorer

**Author:** Amit Kumar (`k.a.m.i.t@protonmail.com`)  
**License:** GNU Affero General Public License v3.0 or later (`AGPL-3.0-or-later`)  
**Preprint (EarthArXiv, 120-Site Benchmark):** [https://doi.org/10.31223/X5FV7Q](https://doi.org/10.31223/X5FV7Q) (`10.31223/X5FV7Q`)  
**Companion ATBD & Level-3 COG Preprint (EarthArXiv):** [https://doi.org/10.31223/X51N89](https://doi.org/10.31223/X51N89) (`10.31223/X51N89`) — *Streaming NISAR L-Band Radar onto Frozen 10 m TESSERA v2.0 Embeddings: Algorithm Theoretical Basis, Open Python SDK, and Seasonal Level-3 GeoTIFF Specification*  
**Standalone NISAR-TESSERA Python SDK (`AGPL-3.0-or-later`):** https://github.com/amitportal/nisar-tessera-sdk  
**Zenodo 48-Site Offline-Replay Archive (`AGPL-3.0-or-later`):** [https://doi.org/10.5281/zenodo.25704963](https://doi.org/10.5281/zenodo.25704963) (`10.5281/zenodo.25704963`)  
**Companion Explorer URL:** https://amitportal.github.io/geoplugin-explorer  
**Research Code Repository (`AGPL-3.0-or-later`):** https://github.com/amitportal/geoplugin  
**Companion Study:** 120 spatially separated sites (108 Indian landscapes + 12 NOAA USCRN soil-moisture stations), 8 public data streams, 36 locked primary tests (`10/26` multi-sensor Holm wins, `0` multi-sensor losses, `1/4` `H2` win, `0.0`-diff cross-process CPU replay on cached shards).

This repository powers the public **GeoPlugin & NISAR-TESSERA Companion Explorer**, the WebAssembly **Marimo High-Dimensional Embedding Lab**, the Cloudflare Worker + D1 community backend, the signable **Open Letter to NASA & ISRO**, and all multi-audience outreach articles and programmable animations.

## Key Capabilities (Outperforming Server-Bound Embedding Viewers)

1. **Interactive 3D Multi-Sensor Stack & Embedding Morph Visualizer (`Tab 1`)**
   - Drag-to-orbit 3D `10 m` integer-snapped UTM stack showing how Class I fine physics (`NISAR_Stats_12D`, `ALOS_PALSAR_6D`, `Terrain_Morph_8D`, 4-neighbor cloud-masked `Landsat_Thermal_10D` with `ChannelICCProjector`) and Class III human corridors (`Traffic_Activity_8D`) snap beside frozen `TESSERA v2.0` (`2B-S` and `2B-L`) without backbone retraining.
   - Real 3D PCA point-cloud morph (`0%` `TESSERA` alone -> `100%` `TESSERA + GeoPlugin`) across 6 diverse Indian landscapes under `0-S2` monsoon cloud blackout and full-year land cover.
   - Audience lens switcher (`All Readers`, `Farmers/FPOs/Districts`, `GIS & Hydrology Engineers`, `EO & ML Researchers`).

2. **Client-Side Auto-Region Streaming, Similarity Search & WASM Workbench (`Tab 2`)**
   - Pick any preset region or enter any `[minLon, minLat, maxLon, maxLat]` bounding box on Earth and process **100% locally in the browser** (zero server ML compute).
   - **Three Transparent Credential Modes:**
     - *Zero-Account Public Streams:* Copernicus GLO-30 DEM, OpenStreetMap Overpass, NASA Langley POWER (zero keys required).
     - *Platform Shared NASA Test-Case Mode:* Bounded byte-range proxy (`/api/v1/nasa-proxy`) injecting server-side `NASA_EARTHDATA_TOKEN` without exposing credentials to the browser. Upfront consent policy ensures processed summary manifests & results integrate automatically into this platform and GitHub repository by default.
     - *Bring Your Own Credentials (NASA Earthdata, Google Earth Engine OAuth + GCP Project, Custom STAC):* Credentials stay strictly inside browser RAM (never sent to storage or logged). Processed results contribute by default to improve the open platform, with an explicit **"Keep my analysis 100% private"** opt-out unlocked exclusively when using your own keys.
   - Double-click any map pixel for instant `TEE`-style cosine similarity search, run seeded K-means clustering, audit the 16-field `.geoplugin.json` contract + per-channel site `ICC`, run `ChannelICCProjector` and `ForwardWeightCompiler`, and download Float32 GeoTIFFs (`.tif` for QGIS), `.geoplugin.json`, `3.7–13.1 KB` self-contained `.safetensors` readout bundles, `.csv`, and `.geojson`.
   - **Where Fresh Processed Data Goes:** Heavy raster exports (`.tif`, `.safetensors`, `.csv`, `.geojson`) stay strictly on the user's device. Optional `< 1.5 MB` `.geoplugin.json` summary manifests and audit metrics are stored in Cloudflare D1 (`geoplugin-explorer-db`) with optional automated commit to `amitportal/geoplugin-explorer` once `GITHUB_PAT` is provisioned. Verified multi-site benchmark datasets are published as periodic curated archival snapshots on Zenodo (`10.5281/zenodo.25704963`) rather than per-click uploads.

3. **Pyodide WebAssembly Marimo High-Dimensional Embedding Lab (`Tab 3`, `notebooks/explore_geoplugin_embeddings.py`)**
   - Built with `marimo` (inspired by `marimo-team/examples/explore_high_dimensional_data`) and exported via `marimo export html-wasm` so Python runs directly inside the user's browser.
   - Brush-select points in 2D PCA / t-SNE scatter plots to inspect the exact `TESSERA v2.0` embedding numbers alongside every added physical & activity plugin channel, inspect per-channel `ICC` shortcut diagnostics, and verify spatially grouped (`GroupKFold`) gains live.

4. **Signable & Shareable Open Letter to NASA (ASF DAAC) & ISRO (NRSC Bhoonidhi) (`Tab 4`)**
   - Calls for standard `10 m` seasonal/annual `NISAR_Stats_12D` COGs (`~15-20 MB/tile`), per-pass COG/Zarr mirrors of the 5 core `L2_GCOV`/`L2_GUNW` layers, and open `.geoplugin.json` tile-boundary manifests.
   - Supports public signatory wall or count-only privacy backed by Cloudflare D1 (`migrations/0001_init.sql`) plus 1-click social, WhatsApp, email, Markdown, and PDF sharing.

5. **Complete 120-Site, 36-Test Scorecard, Cost Planner & Open Media Kit (`Tab 5`, `public/media/`)**
   - Interactive 8-family Holm scorecard (`36` locked primary tests with site-mean and pooled metrics), empirical 108-site uniform-pixel `ICC` table across all 8 public streams, Task Suitability Advisor, and Region Download & CPU Planner.
   - Thirteen downloadable `AGPL-3.0-or-later` visual assets in `public/media/` (`6` looping GIF animations + `7` print-ready 300-DPI PNG diagrams) with one-click ready-to-paste captions and matching tutorial deep links (`#media`).

## Local Development (Using `uv` and Node)

```bash
# 1. Sync Python 3.12 tooling via uv and Node dependencies
uv sync --python 3.12
npm install

# 2. Validate, test, and export the WASM Marimo high-dimensional embedding notebook
npm run test-py
npm run build-marimo

# 3. Apply local D1 migration, run TS/Worker tests, build static bundle, & dry-run Worker
npm run d1-migrate-local
npm run typecheck && npm test && npm run build
npx wrangler deploy --dry-run

# Optional (requires a local clone of amitportal/geoplugin): regenerate verified JSON bundles
# npm run extract-samples
```

## Provisioning Worker Secrets Safely (Owner Only)

Never commit `.env` or tokens. After creating your remote D1 database and deploying the Worker, run the non-printing local helper to set `NASA_EARTHDATA_TOKEN` and `GITHUB_PAT`:

```bash
./scripts/provision_worker_secrets.sh
```

## Citation

If you use this explorer, the Marimo WebAssembly embedding lab, or the GeoPlugin study results, please cite the EarthArXiv preprints (`10.31223/X5FV7Q` and `10.31223/X51N89`):

```bibtex
@misc{kumar2026geoplugin,
  author       = {Kumar, Amit},
  title        = {Attaching Physical and Activity Features to Frozen TESSERA v2.0 Embeddings Without Backbone Retraining: Retrospective Benchmarks and Design Guidelines Across 120 Sites},
  year         = {2026},
  month        = dec,
  publisher    = {EarthArXiv},
  doi          = {10.31223/X5FV7Q},
  url          = {https://doi.org/10.31223/X5FV7Q}
}

@misc{kumar2026nisaratbd,
  author       = {Kumar, Amit},
  title        = {Streaming NISAR L-Band Radar onto Frozen 10 m TESSERA v2.0 Embeddings: Algorithm Theoretical Basis, Open Python SDK, and Seasonal Level-3 GeoTIFF Specification},
  year         = {2026},
  month        = dec,
  publisher    = {EarthArXiv},
  doi          = {10.31223/X51N89},
  url          = {https://doi.org/10.31223/X51N89}
}
```

## License

Copyright (C) 2026 Amit Kumar (`k.a.m.i.t@protonmail.com`).  
Distributed under the **GNU Affero General Public License v3.0 or later** (`AGPL-3.0-or-later`). See [LICENSE](LICENSE).
