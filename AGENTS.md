# AGENTS.md

Contributor and coding-agent guide for **GeoPlugin & NISAR-TESSERA Companion Explorer** (`https://github.com/amitportal/geoplugin-explorer`, live at `https://amitportal.github.io/geoplugin-explorer`).

**Preprint (EarthArXiv):** [https://doi.org/10.31223/X5FV7Q](https://doi.org/10.31223/X5FV7Q) (`10.31223/X5FV7Q`)  
**Research Code Repository:** `https://github.com/amitportal/geoplugin`  
**License:** GNU Affero General Public License v3.0 or later (`AGPL-3.0-or-later`). Include the SPDX header `// SPDX-License-Identifier: AGPL-3.0-or-later` or `# SPDX-License-Identifier: AGPL-3.0-or-later` in new source files.

## Project Overview

This repository builds the client-side WebAssembly, 3D multi-sensor stack, and Marimo high-dimensional embedding explorer companion to [`amitportal/geoplugin`](https://github.com/amitportal/geoplugin), along with an optional Cloudflare Worker + D1 backend (`worker/index.ts`, `migrations/0001_init.sql`) for the signable Open Letter to NASA & ISRO and bounded byte-range proxy.

## Verification Commands

Run these from the repository root before opening a pull request or deploying:

```bash
# TypeScript check, Vitest suite, and production static build
npm run typecheck
npm test
npm run build

# Python / Marimo notebook verification and WASM export (requires uv + Python 3.12)
npm run test-py
npm run build-marimo

# Dry-run Cloudflare Worker bundle
npx wrangler deploy --dry-run
```

## Engineering Rules

1. **Client-Side Privacy & Zero Credential Leaks:** Never commit `.env` files, API tokens, or real D1 `database_id` values. User-supplied BYOK credentials (NASA Earthdata, GEE OAuth) must remain strictly in browser memory and never be logged or persisted.
2. **Exact Metric Fidelity:** Verified study metrics in `public/data/verified_study_summary.json` and `public/data/verified_geoplugin_sample.json` mirror the locked `GeoPlugin v0.4.0` / `v0.4.1` reports (`120` sites, `36` locked primary tests). Do not fabricate or alter study statistics manually; regenerate via `scripts/extract_verified_samples.py` against a local clone of `amitportal/geoplugin`.
3. **Strict Bounds & Self-Contained Exports:** Browser-side `.geoplugin.json` validation (`src/workbench/geopluginBoundsAndCompiler.ts`) must flag unmeasured `ICC` honestly and enforce `10 m` integer UTM snapping. Exported `.safetensors` readout bundles must embed channel order, projection masks, and class metadata.
4. **GitHub Pages Relative Paths:** Keep `vite.config.ts` configured with `base: './'` so static assets (`./data/...`, `./media/...`, `./marimo-explorer/index.html`) resolve cleanly on both `https://amitportal.github.io/geoplugin-explorer/` and local previews.

## Repository Map

- `src/`: TypeScript application (`main.ts`, `styles.css`, `viz/`, and `workbench/` client-side GeoTIFF, bounds audit, `ChannelICCProjector`, and `ForwardWeightCompiler` modules).
- `tests/`: Vitest suites (`workbench.test.ts`, `worker_and_geoplugin.test.ts`).
- `notebooks/`: Marimo high-dimensional embedding notebook (`explore_geoplugin_embeddings.py`) and verified sample JSON.
- `public/`: Static verified datasets (`data/`), diagrams/GIFs (`media/`), and exported Pyodide WebAssembly Marimo app (`marimo-explorer/`).
- `worker/` & `migrations/`: Optional Cloudflare Worker API and D1 schema.
- `.github/workflows/deploy-pages.yml`: Automated GitHub Pages build and deploy pipeline.
