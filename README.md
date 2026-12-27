# GeoPlugin & NISAR-TESSERA Companion Explorer

**Author:** Amit Kumar (`k.a.m.i.t@protonmail.com`)  
**License:** GNU Affero General Public License v3.0 or later (`AGPL-3.0-or-later`)  
**Live Explorer:** [https://amitportal.github.io/geoplugin-explorer](https://amitportal.github.io/geoplugin-explorer)  
**Research Code & Verification Repository:** [https://github.com/amitportal/geoplugin](https://github.com/amitportal/geoplugin)  
**Companion Study:** 120 spatially separated sites (108 Indian landscapes + 12 NOAA USCRN soil-moisture stations), 8 public data streams, 36 locked primary tests (`10/26` multi-sensor Holm wins, `0` multi-sensor losses, `1/4` `H2` win, `0.0`-diff cross-process CPU replay on cached shards).

This repository powers the public **GeoPlugin & NISAR-TESSERA Companion Explorer**, the Pyodide WebAssembly **Marimo High-Dimensional Embedding Lab**, the optional Cloudflare Worker + D1 backend, and the signable **Open Letter to NASA & ISRO**.

## Key Capabilities

1. **Interactive 3D Multi-Sensor Stack & Embedding Morph Visualizer (`Tab 1`)**
   - Drag-to-orbit 3D `10 m` integer-snapped UTM stack showing how Class I fine physics (`NISAR_Stats_12D`, `ALOS_PALSAR_6D`, `Terrain_Morph_8D`, 4-neighbor cloud-masked `Landsat_Thermal_10D` with `ChannelICCProjector`) and Class III human corridors (`Traffic_Activity_8D`) snap beside frozen `TESSERA v2.0` (`2B-S` and `2B-L`) without backbone retraining.
   - Real 3D PCA point-cloud morph (`0%` `TESSERA` alone -> `100%` `TESSERA + GeoPlugin`) across 6 Indian landscapes under `0-S2` monsoon cloud blackout and full-year land cover.
   - Audience lens switcher (`All Readers`, `Farmers/FPOs/Districts`, `GIS & Hydrology Engineers`, `EO & ML Researchers`).

2. **Client-Side Auto-Region Streaming, Similarity Search & WASM Workbench (`Tab 2`)**
   - Pick a preset region or enter any `[minLon, minLat, maxLon, maxLat]` bounding box on Earth and process locally in the browser (zero server ML compute).
   - **Three Transparent Credential Modes:**
     - *Zero-Account Public Streams:* Copernicus GLO-30 DEM, OpenStreetMap Overpass, NASA Langley POWER (zero keys required).
     - *Platform Shared NASA Test-Case Mode:* Bounded byte-range proxy (`/api/v1/nasa-proxy`) injecting server-side `NASA_EARTHDATA_TOKEN` without exposing credentials to the browser.
     - *Bring Your Own Credentials (NASA Earthdata, Google Earth Engine OAuth + GCP Project, Custom STAC):* Credentials stay strictly inside browser RAM (never sent to storage or logged), with an explicit **"Keep my analysis 100% private"** opt-out.
   - Double-click any map pixel for instant cosine similarity search, run seeded K-means clustering, audit the 16-field `.geoplugin.json` contract + per-channel site `ICC`, run `ChannelICCProjector` and `ForwardWeightCompiler`, and download Float32 GeoTIFFs (`.tif` for QGIS), `.geoplugin.json`, `3.7–13.1 KB` self-contained `.safetensors` readout bundles, `.csv`, and `.geojson`.

3. **Pyodide WebAssembly Marimo High-Dimensional Embedding Lab (`Tab 3`, `notebooks/explore_geoplugin_embeddings.py`)**
   - Built with `marimo` and exported via `marimo export html-wasm` so Python runs directly inside the browser.
   - Brush-select points in 2D PCA / t-SNE scatter plots to inspect the exact `TESSERA v2.0` embedding numbers alongside every added physical and activity plugin channel, inspect per-channel `ICC` diagnostics, and verify spatially grouped (`GroupKFold`) gains live.

4. **Signable & Shareable Open Letter to NASA (ASF DAAC) & ISRO (NRSC Bhoonidhi) (`Tab 4`)**
   - Calls for standard `10 m` seasonal/annual `NISAR_Stats_12D` COGs (`~15–20 MB/tile`), per-pass COG/Zarr mirrors of the 5 core `L2_GCOV`/`L2_GUNW` layers, and open `.geoplugin.json` tile-boundary manifests.
   - Supports a public signatory wall or count-only privacy backed by Cloudflare D1 (`migrations/0001_init.sql`).

## Direct Deep Links

Share links directly into any tab, scenario, or added-number filter:

- 3D Tile-Boundary Stack: `https://amitportal.github.io/geoplugin-explorer/#3d-stack`
- 3D Monsoon Cloud Blackout (`0-S2`) Added-Number Filter: `https://amitportal.github.io/geoplugin-explorer/#monsoon`
- Marimo Lab — Monsoon Cloud Blackout (`0-S2`, code hidden by default, editable in browser): `https://amitportal.github.io/geoplugin-explorer/#marimo-monsoon`
- Marimo Lab — USCRN `5 cm` Soil Moisture: `https://amitportal.github.io/geoplugin-explorer/#marimo-soil`
- Marimo Lab — USCRN Without Modeled `GWETTOP`: `https://amitportal.github.io/geoplugin-explorer/#marimo-no-gwettop`
- Marimo Lab — Thermal `ICC` Audit (`Landsat_Thermal_10D`): `https://amitportal.github.io/geoplugin-explorer/#marimo-thermal`
- Marimo Lab — Open Directly in Editable Python Code Mode: `https://amitportal.github.io/geoplugin-explorer/#marimo-code`
- Browser `.safetensors` Compiler (`6` Indian Landscapes): `https://amitportal.github.io/geoplugin-explorer/#compiler`
- Double-Click Cosine Similarity Search (`24x24` Village Demo): `https://amitportal.github.io/geoplugin-explorer/#similarity`
- Open Letter to NASA & ISRO: `https://amitportal.github.io/geoplugin-explorer/#open-letter`
- All 36 Locked Primary Tests (Technical Scorecard): `https://amitportal.github.io/geoplugin-explorer/#all-36-tests`
- Empirical 108-Site `ICC` Table: `https://amitportal.github.io/geoplugin-explorer/#icc-table`

## Local Development (Using `uv` and Node)

```bash
# 1. Install frontend and Worker dependencies
npm ci

# 2. Typecheck, run tests, and build static site (including Marimo WASM app)
npm run typecheck && npm test && npm run build

# 3. Preview locally
npm run preview

# Optional: rebuild verified samples against a sibling clone of amitportal/geoplugin
uv sync --python 3.12
npm run extract-samples
npm run test-py
npm run build-marimo

# Optional: local Cloudflare Worker + D1 dry-run
npm run d1-migrate-local
npx wrangler deploy --dry-run
```

## Provisioning Worker Secrets Safely (Deployment Maintainers)

Never commit `.env` or tokens. After creating a remote D1 database and deploying the Worker, run the non-printing helper to set `NASA_EARTHDATA_TOKEN` and `GITHUB_PAT`:

```bash
./scripts/provision_worker_secrets.sh
```

## License

Copyright (C) 2026 Amit Kumar (`k.a.m.i.t@protonmail.com`).  
Distributed under the **GNU Affero General Public License v3.0 or later** (`AGPL-3.0-or-later`). See [LICENSE](LICENSE).
