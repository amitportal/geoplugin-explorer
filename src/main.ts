// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * GeoPlugin & NISAR-TESSERA Companion Explorer
 * Author: Amit Kumar <k.a.m.i.t@protonmail.com>
 *
 * Client-side WebAssembly & Browser Explorer surpassing TEE with:
 *  - Interactive 3D Tile-Boundary Stack & 3D Embedding Space Morph Visualizer
 *  - Auto-Region Streaming (Zero-Account, Shared NASA Test-Case Proxy, or BYOK NASA/GEE/STAC)
 *  - Transparent Sharing Policy Enforcement (Mandatory on Shared NASA, Opt-Out Unlocked on BYOK)
 *  - Provisional Design Bounds & Per-Channel Site ICC Auditor + ChannelICCProjector
 *  - Convex ForwardWeightCompiler (< 20 KB .safetensors export) + Double-Click Similarity Search
 *  - Embedded Pyodide WASM Marimo High-Dimensional Embedding Lab
 *  - Signable & Shareable Open Letter to NASA ASF DAAC & ISRO NRSC Bhoonidhi
 *  - Complete 120-Site, 36-Locked-Test Scorecard & Public Media Pack
 */

import './styles.css';
import vizSpecs from './viz/viz_specs.json';
import {
  create3DEmbeddingMorphSim,
  create3DTileBoundaryStackSim,
  createCloudCanopySim,
  drawTwelvePassTimeline,
  drawVillageGridCanvas,
  type Embedding3DPoint,
} from './viz/nisar_viz_engine.js';
import {
  NISAR_STATS_12D_CHANNELS,
  computeStats12FromPassRecords,
  type RawPassObservation,
} from './workbench/stats12Math';
import {
  buildCsvString,
  buildGeoJsonPoints,
  dequantizeGeoTesseraNpy,
  parseCsvText,
  readGeoTiffBuffer,
  writeFloat32GeoTiff,
} from './workbench/npyAndTiff';
import {
  fitLogisticProbe,
  fitRidgeProbe,
  getSoilMoistureDemo,
  getVillageMonsoonGridDemo,
} from './workbench/localProbes';
import {
  applyChannelIccProjector,
  compileForwardWeights,
  cosineSimilaritySearch,
  seededKMeans,
  snapBboxTo10mUtmGrid,
  type CompiledDualBlockWeights,
  type GeoPluginManifest,
} from './workbench/geopluginBoundsAndCompiler';
import {
  assertNoCredentialsInPayload,
  resolveSharingPolicy,
  streamAndProcessRegionLocally,
  type CredentialMode,
  type UserCredentialConfig,
} from './workbench/regionAutoStreamer';
import {
  buildCanonicalShareUrl,
  buildMarimoIframeSrc,
  parseExplorerRoute,
  serializeExplorerHash,
  type ExplorerRouteState,
  type LensId,
  type MarimoLessonId,
  type MarimoScenarioId,
  type TabId,
} from './workbench/deepLinks';

interface SamplePixel {
  pixel_id: string;
  site_id: string;
  region: string;
  state: string;
  lon: number;
  lat: number;
  row: number;
  col: number;
  ssl_uniform: number;
  worldcover_label: string;
  jrc_class: string;
  emb_2bs_128d: number[];
  emb_monsoon_64d: number[];
  plugin_za32: number[];
  pca3_wc_base: [number, number, number];
  pca3_wc_fused: [number, number, number];
  pca3_monsoon_base: [number, number, number];
  pca3_monsoon_fused: [number, number, number];
}

interface UscrnOverpassRow {
  station_id: string;
  state: string;
  lon: number;
  lat: number;
  overpass_idx: number;
  vwc_5cm_m3m3: number;
  sme2_200m_m3m3: number | null;
  sme2_bit0_recommended: boolean;
  emb_2bl_32d: number[];
  gcov_overpass_9d: number[];
  nisar_stats_12d: number[];
  terrain_morph_8d: number[];
  met_causal_8d: number[];
  landsat_causal_3d: number[];
}

interface VerifiedSampleBundle {
  plugin_za32_channel_names: string[];
  pan_india_48train_projected_indices: number[];
  pan_india_48train_icc_per_channel: number[];
  landscapes: { site_id: string; region: string; state: string; lon: number; lat: number }[];
  pixels: SamplePixel[];
  uscrn_overpasses: UscrnOverpassRow[];
}

interface StudySummaryBundle {
  primary_tests: {
    family: string;
    test_id: string;
    metric: string;
    n_blocks: number;
    site_base?: number | null;
    site_cand?: number | null;
    pooled_base: number | null;
    pooled_cand: number | null;
    sign_reversal?: boolean;
    delta: number;
    ci95: [number, number];
    sites_better: number;
    p_raw: number;
    p_holm: number;
    outcome: string;
  }[];
  icc_bounds_table: {
    plugin_id: string;
    spatial_class: string;
    native_support_radius_m: number;
    core36_mean_icc: number;
    core36_max_icc: number;
    pan108_mean_icc: number | null;
    pan108_max_icc: number | null;
    direct_bound_pass: boolean;
    recommended_mode: string;
  }[];
}

interface WorkbenchState {
  mode: 'none' | 'grid' | 'points';
  title: string;
  width: number;
  height: number;
  bbox: [number, number, number, number];
  bands: Float32Array[];
  bandNames: string[];
  featureDim: number;
  rows: {
    id: string;
    lon: number;
    lat: number;
    features: number[];
    observed?: string | number;
    predicted?: string | number;
  }[];
  metricSummary: string;
  taskKind: 'regression' | 'classification' | 'features-only';
  classPalette?: Record<string, string>;
  predictedLabelsGrid?: string[];
  similarityScores?: Float32Array;
  queryPixelIdx?: number;
  kmeansClusters?: number[];
  manifest?: GeoPluginManifest;
  compiledWeights?: CompiledDualBlockWeights;
}

const DEFAULT_API_BASE = 'https://geoplugin-explorer-api.mission-azaadi.workers.dev';
const CANONICAL_URL = 'https://amitportal.github.io/geoplugin-explorer';
const PREPRINT_DOI = '10.31223/X5FV7Q';
const PREPRINT_URL = `https://doi.org/${PREPRINT_DOI}`;
const SDK_REPO_URL = 'https://github.com/amitportal/nisar-tessera-sdk';
const ZENODO_DOI = '10.5281/zenodo.25704963';
const ZENODO_URL = `https://doi.org/${ZENODO_DOI}`;
const CLASS_COLORS = ['#0f766e', '#1d4ed8', '#d97706', '#65a30d', '#9333ea', '#be123c', '#0284c7', '#475569'];

const STREAM_CHANNEL_RANGES: Record<'all' | 'thermal' | 'terrain' | 'traffic' | 'alos', [number, number]> = {
  all: [0, 32],
  thermal: [0, 10],
  terrain: [10, 18],
  traffic: [18, 26],
  alos: [26, 32],
};

const CHANNEL_SHORT_HELP: Record<string, string> = {
  lst_k_mean_norm: 'Annual mean surface temperature (regional heat offset; high site ICC -> tile-centred)',
  lst_k_p90_norm: 'Peak hot-season surface temperature (high site ICC -> tile-centred)',
  lst_k_iqr_norm: 'Seasonal surface temperature spread across clear passes',
  lst_local_anom_mean: '210 m local cooling/warming anomaly (evaporative cooling; near-zero ICC -> kept direct)',
  lst_local_anom_p90: '90th-percentile 210 m local thermal contrast',
  emis_b10_mean_norm: 'Thermal emissivity separating bare soil, built-up, and water',
  clear_obs_frac: 'Clear-sky thermal observation fraction (4-neighbor cloud masked)',
  slope_deg_norm: 'Copernicus GLO-30 terrain slope (major driver of canopy height & runoff)',
  tpi_50m_norm: '50 m micro-topographic ridge/depression index',
  tpi_300m_norm: '300 m hillslope vs valley position index',
  tpi_1000m_norm: '1,000 m watershed relief position index',
  tri_norm: 'Terrain ruggedness index (local surface roughness)',
  twi_proxy_norm: 'Topographic wetness proxy (drainage accumulation & wet paddy basins)',
  road_presence_10m: 'Exact 10 m OpenStreetMap road corridor presence',
  traffic_cap_density_50m: '50 m local street capacity density',
  traffic_cap_density_250m: '250 m neighborhood road density (separates settlements under clouds)',
  traffic_cap_density_1000m: '1,010 m urban / peri-urban transport density',
  log_dist_major_arterial_norm: 'Log distance to nearest major arterial road (capped at 5 km)',
  intersection_density_250m: '250 m street intersection density',
  rail_corridor_density_250m: '250 m rail corridor density',
  alos_hh_db_norm: '25 m L-band HH backscatter (cloud-piercing surface & inundation bounce)',
  alos_hv_db_norm: '25 m L-band HV cross-pol bounce (woody canopy & crop volume)',
  alos_rvi_l: 'L-band Radar Vegetation Index 4*HV/(HH+HV) (separates canopy under monsoon clouds)',
  alos_hh_minus_hv_norm: 'L-band HH minus HV polarization ratio (flat water vs leafy volume)',
  alos_local_anom_210m: '210 m local L-band backscatter contrast',
};

const MARIMO_TUTORIAL_LESSONS: {
  id: MarimoLessonId;
  short: string;
  scenario: MarimoScenarioId;
  channel: string;
  colorBy: 'label' | 'channel';
}[] = [
  { id: '1', short: 'Step 1: Three Eyes & Monsoon', scenario: 'monsoon_0s2', channel: 'alos_rvi_l', colorBy: 'channel' },
  { id: '2', short: 'Step 2: Frozen Atlas + Plugins', scenario: 'worldcover_2bs', channel: 'twi_proxy_norm', colorBy: 'label' },
  { id: '3', short: 'Step 3: Regional Shortcut (ICC)', scenario: 'thermal_icc', channel: 'lst_local_anom_mean', colorBy: 'channel' },
  { id: '4', short: 'Step 4: 12 Stats Beat 752k Net', scenario: 'uscrn_soil', channel: 'co_db_n_mean', colorBy: 'channel' },
  { id: '5', short: 'Step 5: 3D Forests & Limits', scenario: 'canopy_terrain', channel: 'slope_deg_norm', colorBy: 'channel' },
  { id: '6', short: 'Step 6: Edit Python & Media Kit', scenario: 'uscrn_no_gwettop', channel: 'log1p_rain_prev_72h', colorBy: 'channel' },
];

const MARIMO_SCENARIO_LABELS: { id: MarimoScenarioId; short: string; defaultChannel: string; lesson: MarimoLessonId }[] = [
  { id: 'monsoon_0s2', short: 'Monsoon Blackout (0-S2)', defaultChannel: 'alos_rvi_l', lesson: '1' },
  { id: 'worldcover_2bs', short: 'Full-Year 2B-S (32D)', defaultChannel: 'twi_proxy_norm', lesson: '2' },
  { id: 'thermal_icc', short: 'Thermal ICC Audit (10D)', defaultChannel: 'lst_local_anom_mean', lesson: '3' },
  { id: 'canopy_terrain', short: 'Forest Terrain & L-Band', defaultChannel: 'slope_deg_norm', lesson: '5' },
  { id: 'jrc_water', short: 'JRC Surface Water (1984-2024)', defaultChannel: 'alos_hh_db_norm', lesson: '5' },
  { id: 'uscrn_soil', short: 'USCRN 5 cm Soil Moisture', defaultChannel: 'co_db_n_mean', lesson: '4' },
  { id: 'uscrn_no_gwettop', short: 'USCRN Without GWETTOP', defaultChannel: 'log1p_rain_prev_72h', lesson: '6' },
];

let verifiedSample: VerifiedSampleBundle | null = null;
let studySummary: StudySummaryBundle | null = null;
let marimoCurrentUrl = '';
let routeState: ExplorerRouteState = {
  tab: 'physics',
  lens: 'all',
  regime: 'monsoon',
  morph: 100,
  site: 'all',
  stream: 'all',
  channel: 'alos_rvi_l',
  colorBy: 'label',
  minPct: 0,
  maxPct: 100,
  scenario: 'monsoon_0s2',
  mode: 'fused_icc',
  iccFilter: 'all',
  marimoColorBy: 'label',
  showCode: false,
  view: 'plain',
  usecase: 'soil',
  km: 11,
  stack: 'za_aw22',
};

function syncBrowserHash(patch?: Partial<ExplorerRouteState>): void {
  if (patch) {
    routeState = { ...routeState, ...patch };
  }
  const nextHash = serializeExplorerHash(routeState);
  if (window.location.hash !== nextHash) {
    try {
      window.history.replaceState(null, '', nextHash);
    } catch {
      window.location.hash = nextHash;
    }
  }
}

async function copyShareUrlWithFeedback(btn: HTMLButtonElement | null, state: Partial<ExplorerRouteState>): Promise<void> {
  const url = buildCanonicalShareUrl(CANONICAL_URL, state);
  try {
    await navigator.clipboard.writeText(url);
  } catch {
    // Fallback for restricted clipboard contexts
    const ta = document.createElement('textarea');
    ta.value = url;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch { /* ignore */ }
    ta.remove();
  }
  if (btn) {
    const prev = btn.textContent ?? 'Copy Link';
    btn.classList.add('copied');
    btn.textContent = 'Link Copied!';
    setTimeout(() => {
      btn.classList.remove('copied');
      btn.textContent = prev;
    }, 1600);
  }
}

function focusSectionById(sectionId?: string): void {
  if (!sectionId) return;
  const el = document.getElementById(sectionId);
  if (!el) return;
  requestAnimationFrame(() => {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    el.classList.add('card-highlight');
    setTimeout(() => el.classList.remove('card-highlight'), 1800);
  });
}

function colorHeatmapRgb(t: number): string {
  const f = Math.max(0, Math.min(1, t));
  if (f < 0.5) {
    const u = f * 2;
    const r = Math.round(30 + (20 - 30) * u);
    const g = Math.round(64 + (184 - 64) * u);
    const b = Math.round(175 + (166 - 175) * u);
    return `rgb(${r},${g},${b})`;
  }
  const u = (f - 0.5) * 2;
  const r = Math.round(20 + (245 - 20) * u);
  const g = Math.round(184 + (158 - 184) * u);
  const b = Math.round(166 + (11 - 166) * u);
  return `rgb(${r},${g},${b})`;
}

let wbState: WorkbenchState = {
  mode: 'none',
  title: '',
  width: 0,
  height: 0,
  bbox: [85.8, 20.2, 85.9, 20.3],
  bands: [],
  bandNames: [],
  featureDim: 12,
  rows: [],
  metricSummary: '',
  taskKind: 'features-only',
};

const LENS_MESSAGES: Record<string, string> = {
  all: 'Start in Tab 1 to spin the 3D multi-sensor stack and see how radar and terrain add onto free 10 m satellite maps. Then test any region in Tab 2, brush real embeddings in Tab 3 (Marimo WASM), or sign the NASA & ISRO Open Letter in Tab 4.',
  farmer: 'Farmers, FPOs & District Offices: Monsoon clouds blind ordinary cameras for four months. Our 120-site tests confirm that attaching zero-account all-weather radar, terrain, and roads (6.20 MiB mixed median per 11 km block) beside frozen 10 m TESSERA restores monsoon mapping on 45 of 48 Indian landscapes and runs offline on a smartphone in under 1 ms.',
  gis: 'GIS & Hydrology Practitioners: Auto-download Copernicus DEM, OSM corridors, NASA POWER, and NASA test-case radar right in Tab 2, audit the 16-field .geoplugin.json contract + 10 m UTM snapping, and export Float32 GeoTIFFs for QGIS plus 3.7–13.1 KB self-contained .safetensors readout bundles.',
  research: 'EO & ML Researchers: Inspect all 36 locked primary tests (10 confirmed multi-sensor wins + H2.3 win, 0 multi-sensor losses, 0.0-diff CPU replay), compare unprojected vs ChannelICCProjector stacks in the live Pyodide Marimo WASM notebook (Tab 3), and review simpler baselines and nulls openly.',
};

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function colorRampTealAmber(t: number): [number, number, number] {
  const f = Math.max(0, Math.min(1, t));
  const r = Math.round(244 * (1 - f) + 15 * f);
  const g = Math.round(238 * (1 - f) + 118 * f);
  const b = Math.round(186 * (1 - f) + 110 * f);
  return [r, g, b];
}

function getApiBase(): string {
  const inp = document.getElementById('in-worker-api') as HTMLInputElement | null;
  if (inp && inp.value.trim().length > 0) return inp.value.trim().replace(/\/$/, '');
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return window.location.origin;
  }
  return DEFAULT_API_BASE;
}

function renderAppShell(): void {
  const app = document.getElementById('app');
  if (!app) return;

  app.innerHTML = `
    <header class="site-header">
      <div class="header-inner">
        <div class="eyebrow">Open Scientific Companion Explorer · EarthArXiv DOI: <a href="${PREPRINT_URL}" target="_blank" rel="noopener" style="color:inherit; text-decoration:underline;">${PREPRINT_DOI}</a> · Zenodo 48-Site Archive: <a href="${ZENODO_URL}" target="_blank" rel="noopener" style="color:inherit; text-decoration:underline;">${ZENODO_DOI}</a> · 120 Sites · AGPL-3.0-or-later</div>
        <div class="header-top">
          <div>
            <h1>GeoPlugin &amp; NISAR-TESSERA Explorer</h1>
            <p class="subtitle">
              Attach physical and human-activity plugins directly beside frozen 10 m <code>TESSERA v2.0</code> (<code>2B-S</code> &amp; <code>2B-L</code>) embeddings with zero backbone retraining.
              Spin the 3D multi-sensor stack, auto-download and process any region on Earth locally on your machine, explore high-dimensional embeddings in WebAssembly Marimo, and sign our Open Letter to NASA &amp; ISRO.
            </p>
          </div>
          <div class="header-actions">
            <a href="#tutorial" id="btn-header-tutorial" class="btn btn-primary" style="padding:7px 13px; font-size:12.5px; text-decoration:none;" title="Open the 6-Step Interactive Tutorial & Auto-Running Marimo Lab">Interactive Step-by-Step Tutorial</a>
            <a href="${PREPRINT_URL}" target="_blank" rel="noopener" class="btn btn-secondary" style="padding:7px 13px; font-size:12.5px; text-decoration:none;" title="Open the EarthArXiv Preprint (DOI: ${PREPRINT_DOI})">Read Preprint (${PREPRINT_DOI})</a>
            <a href="${SDK_REPO_URL}" target="_blank" rel="noopener" class="btn" style="padding:7px 13px; font-size:12.5px; text-decoration:none;" title="Open standalone NISAR-TESSERA Python SDK & reproducible figures on GitHub">NISAR SDK (GitHub)</a>
            <a href="${ZENODO_URL}" target="_blank" rel="noopener" class="btn" style="padding:7px 13px; font-size:12.5px; text-decoration:none;" title="Open the 48-site Zenodo offline-replay archive (${ZENODO_DOI})">48-Site Data (Zenodo)</a>
            <button id="btn-copy-current-link" class="btn" style="padding:7px 13px; font-size:12.5px;" title="Copy a direct shareable URL for the current tab, lens, and active filters">Copy Direct Link to View</button>
            <div class="privacy-badge" title="All raster math, bounds checks, ICC projection, weight compilation, and Marimo Python run directly on your device">
              <span class="privacy-dot"></span>
              100% Client-Side Browser &amp; WASM Compute
            </div>
          </div>
        </div>

        <div class="lens-bar" role="region" aria-label="Audience Lens Selector">
          <span class="lens-label">Explain for my background:</span>
          <button class="lens-btn active" data-lens="all">All Readers</button>
          <button class="lens-btn" data-lens="farmer">Farmers, FPOs &amp; Districts</button>
          <button class="lens-btn" data-lens="gis">GIS &amp; Hydrology Engineers</button>
          <button class="lens-btn" data-lens="research">EO &amp; ML Researchers</button>
          <div id="lens-note" class="lens-note">${LENS_MESSAGES.all}</div>
        </div>

        <nav class="tab-nav" role="tablist" aria-label="Explorer Sections">
          <button class="tab-btn active" data-tab="physics" role="tab" aria-selected="true">1. 3D Stack &amp; Physics</button>
          <button class="tab-btn" data-tab="workbench" role="tab" aria-selected="false">2. Region Explorer &amp; WASM Workbench</button>
          <button class="tab-btn" data-tab="marimo" role="tab" aria-selected="false">3. Interactive Tutorial &amp; Marimo Lab</button>
          <button class="tab-btn" data-tab="letter" role="tab" aria-selected="false">4. Open Letter to NASA &amp; ISRO</button>
          <button class="tab-btn" data-tab="study" role="tab" aria-selected="false">5. 120-Site Study, Planner &amp; Media</button>
        </nav>
      </div>
    </header>

    <main>
      <!-- TAB 1: 3D INTERACTIVE STACK, EMBEDDING MORPH, & SATELLITE PHYSICS -->
      <section id="tab-physics" class="tab-panel active">
        <div class="grid-2">
          <div id="card-3d-stack" class="card">
            <div class="card-head">
              <h2>3D Tile-Boundary Plugin Stack (Drag to Orbit)</h2>
              <button class="btn-link-share" data-share-shortcut="3d-stack" title="Copy direct link to 3D Tile-Boundary Stack">Copy Link</button>
            </div>
            <p class="lead">
              Watch how physical and road-corridor layers snap onto the exact 10 m integer UTM grid beside frozen <code>TESSERA v2.0</code> without modifying a single backbone weight.
            </p>
            <div class="toggle-strip">
              <label><input id="chk-3d-lband" type="checkbox" checked /> NISAR/ALOS L-Band</label>
              <label><input id="chk-3d-terrain" type="checkbox" checked /> 30 m Terrain TWI</label>
              <label><input id="chk-3d-thermal" type="checkbox" checked /> Landsat Thermal</label>
              <label><input id="chk-3d-icc" type="checkbox" checked /> ChannelICCProjector</label>
              <label><input id="chk-3d-traffic" type="checkbox" checked /> OSM Roads</label>
              <label><input id="chk-3d-cloud" type="checkbox" checked /> Monsoon Clouds</label>
              <label><input id="chk-3d-spin" type="checkbox" checked /> Auto-Orbit</label>
            </div>
            <div class="control-group" style="margin-bottom:10px;">
              <label for="sl-3d-explode">Layer Separation (Slide left to snap onto 10 m grid) <span id="val-3d-explode">65%</span></label>
              <input id="sl-3d-explode" type="range" min="0" max="100" value="65" />
            </div>
            <div class="canvas-wrap">
              <canvas id="cv-3d-stack" class="interactive-3d" width="560" height="390"></canvas>
            </div>
          </div>

          <div id="card-3d-embed" class="card">
            <div class="card-head">
              <h2>3D Embedding Morph &amp; Added-Number Filter</h2>
              <button id="btn-share-3d-embed" class="btn-link-share" title="Copy direct link to this exact 3D scenario and added-number filter">Copy Link</button>
            </div>
            <p class="lead">
              Real verified pixels across 6 Indian landscapes. Filter by scenario, landscape, and any specific added physical/activity number to see where each added number sits in the embedding space.
            </p>
            <div class="controls-bar" style="margin-bottom:8px;">
              <div class="control-group">
                <label for="sel-3d-regime">Scenario Regime</label>
                <select id="sel-3d-regime">
                  <option value="monsoon" selected>0-S2 Monsoon Blackout (+ All-Weather 22D)</option>
                  <option value="wc">Full-Year Land Cover (2B-S + Fine 32D)</option>
                  <option value="jrc">Surface Water Regimes (JRC 1984-2024)</option>
                </select>
              </div>
              <div class="control-group">
                <label for="sel-3d-site">Landscape Filter</label>
                <select id="sel-3d-site">
                  <option value="all" selected>All 6 Indian Landscapes (360 px)</option>
                </select>
              </div>
              <div class="control-group">
                <label for="sl-3d-morph">Plugin Blend Weight <span id="val-3d-morph">100%</span></label>
                <input id="sl-3d-morph" type="range" min="0" max="100" value="100" />
              </div>
            </div>
            <div class="controls-bar" style="margin-bottom:10px;">
              <div class="control-group">
                <label for="sel-3d-stream">Added-Number Stream</label>
                <select id="sel-3d-stream">
                  <option value="all" selected>All Added Channels</option>
                  <option value="alos">ALOS PALSAR L-Band (6D)</option>
                  <option value="terrain">Terrain Morphology (8D)</option>
                  <option value="traffic">OSM Traffic &amp; Roads (8D)</option>
                  <option value="thermal">Landsat Thermal (10D)</option>
                </select>
              </div>
              <div class="control-group">
                <label for="sel-3d-channel">Inspect Added Number</label>
                <select id="sel-3d-channel"></select>
              </div>
              <div class="control-group">
                <label for="sel-3d-color">Color 3D Cloud By</label>
                <select id="sel-3d-color">
                  <option value="label" selected>Ground-Truth Class</option>
                  <option value="channel">Selected Added Number (Heatmap)</option>
                </select>
              </div>
              <div class="control-group">
                <label for="sl-3d-minpct">Highlight Percentile Window <span id="val-3d-pct">0% – 100%</span></label>
                <div style="display:flex; gap:6px; align-items:center;">
                  <input id="sl-3d-minpct" type="range" min="0" max="90" step="5" value="0" title="Minimum percentile" />
                  <input id="sl-3d-maxpct" type="range" min="10" max="100" step="5" value="100" title="Maximum percentile" />
                </div>
              </div>
            </div>
            <div class="canvas-wrap">
              <canvas id="cv-3d-embed" class="interactive-3d" width="560" height="340"></canvas>
            </div>
            <div id="embed-filter-readout" class="status-msg" style="margin-top:8px;"></div>
            <div class="btn-row" style="margin-top:8px;">
              <button id="btn-animate-morph" class="btn btn-primary">Animate 0% &rarr; 100% Separation</button>
              <button id="btn-jump-marimo" class="btn">Open This Exact Filter in Marimo WASM &rarr;</button>
            </div>
          </div>
        </div>

        <div id="card-three-satellites" class="card">
          <div class="card-head">
            <h2>Why Three Satellites Work Better Than One</h2>
            <button class="btn-link-share" data-share-shortcut="three-satellites" title="Copy direct link to Three-Satellite Physics Simulator">Copy Link</button>
          </div>
          <p class="lead">
            Drag monsoon clouds, crop canopy, and topsoil wetness to compare sunlight cameras (Sentinel-2), 5.55 cm radar (Sentinel-1), and 24.2 cm L-band radar (NASA-ISRO NISAR).
          </p>
          <div class="controls-bar">
            <div class="control-group">
              <label for="sl-cloud">Monsoon Cloud Cover <span id="val-cloud">85%</span></label>
              <input id="sl-cloud" type="range" min="0" max="100" value="85" />
            </div>
            <div class="control-group">
              <label for="sl-canopy">Crop / Tree Canopy Density <span id="val-canopy">75%</span></label>
              <input id="sl-canopy" type="range" min="0" max="100" value="75" />
            </div>
            <div class="control-group">
              <label for="sl-moisture">Topsoil Wetness (top 5 cm) <span id="val-moisture">0.30 m&sup3;/m&sup3;</span></label>
              <input id="sl-moisture" type="range" min="5" max="45" value="30" />
            </div>
          </div>
          <div class="canvas-wrap">
            <canvas id="cv-cloud-canopy" width="900" height="320"></canvas>
          </div>
        </div>

        <div class="grid-2">
          <div id="card-village-grid" class="card">
            <div class="card-head">
              <h2>400&times; Sharper Farm Detail &amp; Lower Moisture Error</h2>
              <button class="btn-link-share" data-share-shortcut="village-grid" title="Copy direct link to 10 m vs 200 m Farm Detail Demo">Copy Link</button>
            </div>
            <p class="lead">
              Official NASA 200 m <code>L3_SME2</code> averages 4 hectares (~10 acres) into 1 value. In our retrospective <code>USCRN</code> benchmark, adding multi-sensor GeoPlugins cuts pooled error from 0.117 to <strong>0.087 m&sup3;/m&sup3;</strong> on identical quality-checked frames (<code>n = 70</code>; <code>0.090</code> without <code>GWETTOP</code>) while separating 400 individual 10 m cells.
            </p>
            <div class="btn-row">
              <button id="btn-grid-200m" class="btn">Official 200 m Pixel (1 value)</button>
              <button id="btn-grid-10m" class="btn btn-primary">10 m TESSERA + GeoPlugin (400 values)</button>
            </div>
            <div class="control-group" style="margin-bottom:10px;">
              <label for="sl-soil-boost">Monsoon Rain Shift <span id="val-soil-boost">+0.00 m&sup3;/m&sup3;</span></label>
              <input id="sl-soil-boost" type="range" min="-10" max="10" value="0" />
            </div>
            <div class="canvas-wrap">
              <canvas id="cv-village-grid" width="380" height="310"></canvas>
            </div>
            <div id="village-grid-readout" class="status-msg"></div>
          </div>

          <div id="card-timeline" class="card">
            <div class="card-head">
              <h2>Repeat-Pass Ploughing, Flooding &amp; Harvest Detection</h2>
              <button class="btn-link-share" data-share-shortcut="timeline" title="Copy direct link to 12-Day Repeat-Pass Timeline">Copy Link</button>
            </div>
            <p class="lead">
              NISAR passes every 12 days. Slide the field disturbance day to watch backscatter (<code>GCOV</code>) and 12-day ground stillness (<code>GUNW</code> coherence) summarize into deterministic physics numbers.
            </p>
            <div class="control-group" style="margin-bottom:10px;">
              <label for="sl-event-day">Plough / Flood / Harvest Day <span id="val-event-day">Day 48</span></label>
              <input id="sl-event-day" type="range" min="12" max="120" step="6" value="48" />
            </div>
            <div class="canvas-wrap">
              <canvas id="cv-timeline" width="520" height="270"></canvas>
            </div>
            <div id="timeline-readout" class="status-msg"></div>
          </div>
        </div>

        <div id="card-streams" class="card">
          <div class="card-head">
            <h2>All 8 Public Data Streams &amp; The 12 <code>NISAR_Stats_12D</code> Numbers</h2>
            <button class="btn-link-share" data-share-shortcut="streams" title="Copy direct link to 8 Public Streams & 12 NISAR Numbers">Copy Link</button>
          </div>
          <p class="lead">
            Click any of our 8 evaluated public streams (or the 12 zero-training NISAR formulas below) to inspect its spatial class, measured site <code>ICC</code> across 108 Indian landscapes, download cost, and attachment rule.
          </p>
          <div id="stream-grid" class="channel-grid" style="margin-bottom:14px;"></div>
          <h3 style="margin-top:16px;">Inside <code>NISAR_Stats_12D</code> (Beat a 752,545-Param Neural Encoder on 11/12 USCRN Stations)</h3>
          <div id="channel-grid" class="channel-grid"></div>
          <div id="channel-detail" class="channel-detail-box"></div>
        </div>
      </section>

      <!-- TAB 2: AUTO-REGION EXPLORER, CREDENTIAL MODES, SIMILARITY SEARCH & WASM WORKBENCH -->
      <section id="tab-workbench" class="tab-panel">
        <div id="card-wb-stream" class="card">
          <div class="card-head">
            <h2>Auto-Download &amp; Process Any Region on Earth (100% On Your Machine)</h2>
            <button class="btn-link-share" data-share-shortcut="workbench" title="Copy direct link to Region Explorer & WASM Workbench">Copy Link</button>
          </div>
          <p class="lead">
            Unlike traditional server-bound portals, every raster transform, UTM snap, bounds audit, <code>ChannelICCProjector</code>, K-means cluster, similarity search, and <code>ForwardWeightCompiler</code> executes directly inside your browser. Choose a region and credential mode below.
          </p>

          <div class="btn-row">
            <button class="btn region-preset" data-preset="odisha" data-name="Odisha Coastal Paddy" data-bbox="85.80,20.30,85.90,20.40">Odisha Coastal Paddy</button>
            <button class="btn region-preset" data-preset="assam" data-name="Assam Brahmaputra Floodplain" data-bbox="91.70,26.10,91.80,26.20">Assam Floodplain</button>
            <button class="btn region-preset" data-preset="kutch" data-name="Kutch Semi-Arid Dryland" data-bbox="69.60,23.20,69.70,23.30">Kutch Dryland</button>
            <button class="btn region-preset" data-preset="punjab" data-name="Punjab Irrigated Cropland" data-bbox="74.80,31.30,74.90,31.40">Punjab Cropland</button>
            <button class="btn region-preset" data-preset="bastar" data-name="Bastar Central Forest" data-bbox="81.20,19.60,81.30,19.70">Bastar Forest</button>
            <button class="btn region-preset" data-preset="ghats" data-name="Kolhapur Western Ghats" data-bbox="74.20,16.70,74.30,16.80">Western Ghats</button>
          </div>

          <div class="controls-bar">
            <div class="control-group">
              <label for="reg-name">Region Name</label>
              <input id="reg-name" type="text" value="Odisha Coastal Paddy" />
            </div>
            <div class="control-group">
              <label for="reg-min-lon">Min Lon (&deg;E)</label>
              <input id="reg-min-lon" type="number" step="0.01" value="85.80" />
            </div>
            <div class="control-group">
              <label for="reg-min-lat">Min Lat (&deg;N)</label>
              <input id="reg-min-lat" type="number" step="0.01" value="20.30" />
            </div>
            <div class="control-group">
              <label for="reg-max-lon">Max Lon (&deg;E)</label>
              <input id="reg-max-lon" type="number" step="0.01" value="85.90" />
            </div>
            <div class="control-group">
              <label for="reg-max-lat">Max Lat (&deg;N)</label>
              <input id="reg-max-lat" type="number" step="0.01" value="20.40" />
            </div>
            <div class="control-group">
              <label for="reg-contrib">Contributor Name / Org (Optional)</label>
              <input id="reg-contrib" type="text" placeholder="e.g. District Water Office / Student" />
            </div>
          </div>

          <div class="controls-bar">
            <div class="control-group">
              <label for="sel-cred-mode">Data Access &amp; Credential Mode</label>
              <select id="sel-cred-mode">
                <option value="zero_account" selected>Zero-Account Public Streams (No Keys Needed: DEM, OSM, NASA POWER)</option>
                <option value="shared_nasa_test">Platform Shared NASA Credentials (Test Cases — Mandatory Open Sharing)</option>
                <option value="byok">Bring Your Own Credentials (Own NASA Earthdata / GEE / STAC Keys)</option>
              </select>
            </div>
            <div class="control-group">
              <label for="in-worker-api">Companion API Base URL (for D1 Catalog &amp; NASA Proxy)</label>
              <input id="in-worker-api" type="text" value="${DEFAULT_API_BASE}" />
            </div>
          </div>

          <div id="byok-fields" class="controls-bar" style="display:none;">
            <div class="control-group">
              <label for="in-byok-nasa">Your NASA Earthdata Bearer Token (RAM only)</label>
              <input id="in-byok-nasa" type="password" autocomplete="off" placeholder="Never stored or sent to our platform" />
            </div>
            <div class="control-group">
              <label for="in-byok-gee">Your Google Earth Engine OAuth Token (RAM only)</label>
              <input id="in-byok-gee" type="password" autocomplete="off" placeholder="Optional GEE computePixels token" />
            </div>
            <div class="control-group">
              <label for="in-byok-gee-proj">Your GEE GCP Project ID</label>
              <input id="in-byok-gee-proj" type="text" autocomplete="off" placeholder="e.g. my-ee-project" />
            </div>
            <div class="control-group">
              <label for="in-byok-stac">Optional Custom STAC / Provider Token</label>
              <input id="in-byok-stac" type="password" autocomplete="off" placeholder="Optional" />
            </div>
            <div class="control-group" style="display:flex; align-items:flex-end;">
              <button id="btn-purge-keys" type="button" class="btn btn-danger">Clear My Keys from Browser RAM</button>
            </div>
          </div>

          <div id="policy-banner" class="policy-banner zero"></div>

          <div style="display:flex; flex-direction:column; gap:8px; margin:10px 0;">
            <label id="wrap-ack-shared" style="display:none; font-size:13.5px; font-weight:600; cursor:pointer;">
              <input id="chk-ack-shared" type="checkbox" />
              I understand that using platform NASA test-case credentials runs processing locally on my machine and integrates my processed summary tile &amp; <code>.geoplugin.json</code> manifest into the public platform and <code>amitportal/geoplugin-explorer</code> GitHub repository by default.
            </label>
            <label id="wrap-optout-share" style="font-size:13.5px; cursor:pointer;">
              <input id="chk-optout-share" type="checkbox" />
              <strong>Keep my analysis 100% private</strong> (do not store or share my processed results on the platform — available only when using your own credentials or zero-account local mode).
            </label>
          </div>

          <div class="btn-row">
            <button id="btn-auto-stream" class="btn btn-primary">Auto-Download &amp; Process Region Locally</button>
            <button id="btn-run-real-6site" class="btn btn-secondary">Run Real 6-Landscape TESSERA vs +GeoPlugin &amp; Compile .safetensors</button>
            <button id="btn-run-real-uscrn" class="btn">Run Real 164-Overpass USCRN Soil Moisture Benchmark</button>
            <button id="btn-demo-village" class="btn">1-Click 24&times;24 Village Grid Demo</button>
          </div>
          <div id="wb-status" class="status-msg">Ready. Select any region above to auto-download public data locally, or run a real verified study benchmark in one click.</div>
        </div>

        <div id="wb-results" class="card" style="display:none;">
          <h2 id="wb-result-title">Results</h2>
          <div id="wb-metrics" class="grid-4" style="margin-bottom:14px;"></div>

          <div class="btn-row">
            <button id="btn-dl-tif" class="btn btn-primary" disabled>Download Float32 GeoTIFF (.tif for QGIS)</button>
            <button id="btn-dl-manifest" class="btn" disabled>Download .geoplugin.json Manifest</button>
            <button id="btn-dl-safetensors" class="btn" disabled>Download Compiled Weights (.safetensors)</button>
            <button id="btn-dl-csv" class="btn">Download Features &amp; Predictions (.csv)</button>
            <button id="btn-dl-geojson" class="btn">Download GeoJSON (.geojson)</button>
            <button id="btn-run-kmeans" class="btn">Auto-Cluster (Seeded K-Means)</button>
          </div>

          <div class="grid-2" style="margin-top:14px;">
            <div>
              <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:8px;">
                <h3 style="margin:0;">Interactive Map &amp; Double-Click Similarity Search</h3>
                <select id="sel-preview-band" style="padding:6px 10px; border-radius:6px; border:1px solid var(--border); font-size:13px;"></select>
              </div>
              <div class="canvas-wrap">
                <canvas id="cv-wb-preview" width="460" height="340" style="cursor:crosshair;" title="Double-click any pixel on a grid to run instant TEE-style cosine similarity search"></canvas>
              </div>
              <div id="wb-legend" class="legend-row"></div>
            </div>
            <div>
              <h3>Bounds Audit, Stream Log &amp; Sample Rows</h3>
              <div id="wb-audit-box" class="status-msg" style="margin-top:0; margin-bottom:10px;"></div>
              <div id="wb-table-wrap" class="table-scroll"></div>
            </div>
          </div>
        </div>

        <div id="card-wb-upload" class="card">
          <div class="card-head">
            <h3>Or Load Your Own Local Satellite Files (100% Offline)</h3>
            <button class="btn-link-share" data-share-shortcut="upload" title="Copy direct link to Offline Local Satellite Upload">Copy Link</button>
          </div>
          <div class="grid-3">
            <div class="drop-box">
              <label for="file-nisar">1. NISAR Multi-Pass CSV or Multi-Band GeoTIFF</label>
              <input id="file-nisar" type="file" accept=".csv,.tif,.tiff" />
              <small>CSV columns: <code>pixel_id, lon, lat, hhhh_db, hvhv_db, rtc_n, split_db, coherence</code> (or a 12-band <code>.tif</code>).</small>
            </div>
            <div class="drop-box">
              <label for="file-tessera-grid">2. Optional GeoTessera Tile (<code>.npy</code> + <code>_scales.npy</code>)</label>
              <input id="file-tessera-grid" type="file" accept=".npy" />
              <input id="file-tessera-scales" type="file" accept=".npy" style="margin-top:6px;" />
              <small>Dequantized locally in browser RAM as <code>int8 &times; scale</code>.</small>
            </div>
            <div class="drop-box">
              <label for="file-labels">3. Optional Field Labels CSV (Ground Truth)</label>
              <input id="file-labels" type="file" accept=".csv" />
              <small>Columns: <code>pixel_id, target</code>. Numbers fit Ridge Regression; classes fit Logistic probe.</small>
            </div>
          </div>
          <div class="btn-row" style="align-items:center;">
            <label for="sel-alpha" style="font-size:13.5px; font-weight:600;">Regularization (&alpha;):</label>
            <select id="sel-alpha" style="padding:7px 10px; border-radius:6px; border:1px solid var(--border);">
              <option value="0.1">0.1 (Flexible)</option>
              <option value="1.0" selected>1.0 (Balanced default)</option>
              <option value="10.0">10.0 (Strong shrinkage)</option>
            </select>
            <button id="btn-run-upload" class="btn btn-primary">Compute Features &amp; Fit Local Probe</button>
          </div>
        </div>

        <div id="card-wb-catalog" class="card">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <div>
              <h3 style="margin-bottom:3px;">Community Contributed Regions Catalog</h3>
              <p class="lead" style="margin-bottom:0;">Full exported GeoTIFF (<code>.tif</code>), <code>.safetensors</code>, CSV, and GeoJSON files stay on your device. Shared <code>&lt; 1.5 MB</code> <code>.geoplugin.json</code> summary manifests and audit metrics are saved in Cloudflare D1 (with optional GitHub sync), while verified multi-site benchmark shards are archived as periodic curated releases on <a href="${ZENODO_URL}" target="_blank" rel="noopener">Zenodo (${ZENODO_DOI})</a>.</p>
            </div>
            <div class="btn-row" style="margin:0;">
              <button class="btn-link-share" data-share-shortcut="catalog">Copy Link</button>
              <button id="btn-refresh-catalog" class="btn">Refresh Catalog</button>
            </div>
          </div>
          <div id="catalog-wrap" class="table-scroll"></div>
        </div>
      </section>

      <!-- TAB 3: INTERACTIVE STEP-BY-STEP TUTORIAL & MARIMO WASM LAB -->
      <section id="tab-marimo" class="tab-panel">
        <div id="card-marimo" class="card">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; flex-wrap:wrap; gap:12px;">
            <div>
              <h2>Interactive Step-by-Step Tutorial &amp; Marimo Embedding Lab (Pyodide WASM)</h2>
              <p class="lead" style="margin-bottom:8px;">
                Built with <code>marimo</code> and compiled to WebAssembly with <strong>automatic startup &amp; autorun enabled</strong> (no manual play button needed). Follow the 6-step interactive tutorial with animations and intuition checks, or filter the physical and road numbers added to frozen <code>TESSERA v2.0</code> and brush-select clusters live.
              </p>
            </div>
            <div class="btn-row" style="margin:0;">
              <button id="btn-share-marimo" class="btn-link-share" title="Copy direct link to this tutorial step and scenario">Copy Lesson / Scenario Link</button>
              <a id="lnk-marimo-fullscreen" class="btn btn-primary" href="./marimo-explorer/index.html?view-as=present" target="_blank" rel="noopener">Open Fullscreen WASM &nearr;</a>
              <button id="btn-copy-marimo-uv" class="btn">Copy Local <code>uv run marimo</code></button>
            </div>
          </div>

          <div class="marimo-code-banner">
            <div style="flex:1 1 360px;">
              <strong>Auto-runs automatically on your browser CPU</strong> — code is hidden by default for a clean tutorial &amp; app experience. Switch Python code back on anytime using the <strong>Show &amp; Edit Python Code</strong> button, or press <code>Ctrl+.</code> / <code>&#8984;+.</code> to inspect cells, edit formulas, and watch updated cells <strong>re-run automatically on your own device</strong>.
            </div>
            <button id="btn-toggle-marimo-code" class="btn btn-secondary" style="white-space:nowrap; flex-shrink:0;">Show &amp; Edit Python Code</button>
          </div>

          <div class="shortcut-strip" role="region" aria-label="Interactive Step-by-Step Tutorial Lessons">
            <span class="shortcut-label">Interactive Tutorial:</span>
            ${MARIMO_TUTORIAL_LESSONS.map(
              (ls) => `<button class="pill-btn marimo-lesson-btn" data-lesson="${ls.id}" data-scenario="${ls.scenario}" data-channel="${ls.channel}" data-color-by="${ls.colorBy}">${ls.short}</button>`,
            ).join('')}
          </div>

          <div class="shortcut-strip" role="region" aria-label="Marimo Scenario Presets" style="margin-top:6px;">
            <span class="shortcut-label">Direct Scenario:</span>
            ${MARIMO_SCENARIO_LABELS.map(
              (sc) => `<button class="pill-btn marimo-scenario-btn" data-scenario="${sc.id}" data-channel="${sc.defaultChannel}" data-lesson="${sc.lesson}">${sc.short}</button>`,
            ).join('')}
          </div>

          <div id="marimo-mount" style="margin-top:10px;">
            <div class="status-msg">Booting Pyodide WebAssembly notebook — cells auto-run automatically when Python finishes loading (~5–8 seconds on first visit, 100% client-side CPU).</div>
          </div>
        </div>
      </section>

      <!-- TAB 4: SIGNABLE & SHAREABLE OPEN LETTER TO NASA & ISRO -->
      <section id="tab-letter" class="tab-panel">
        <div class="grid-2" style="grid-template-columns: minmax(340px, 1.35fr) minmax(300px, 0.95fr);">
          <div id="card-letter-text" class="card">
            <div class="card-head">
              <h2>Open Letter to NASA (ASF DAAC) &amp; ISRO (NRSC Bhoonidhi)</h2>
              <button class="btn-link-share" data-share-shortcut="open-letter" title="Copy direct link to the Open Letter">Copy Link</button>
            </div>
            <p class="lead">
              A constructive, evidence-backed community request to turn open 2026 NISAR and Earth-observation archives into immediately usable 10 m infrastructure for district water offices, farming communities, and small labs.
            </p>
            <div id="letter-body" class="letter-paper">
              <p><strong>To:</strong> Leadership &amp; Data Distribution Teams, NASA Earth Science Division / Alaska Satellite Facility (ASF DAAC) and ISRO Earth Observation Applications / National Remote Sensing Centre (NRSC Bhoonidhi)</p>
              <p><strong>Subject:</strong> Making Open 2026 NISAR L-Band Radar Immediately Usable at 10-Metre Resolution Through Seasonal Summary COGs and Open Tile-Boundary Manifests</p>
              <p>Dear NASA and ISRO Teams,</p>
              <p>Making global 2026 NISAR L-band radar data free and open is an extraordinary service to public science. Yet across our 120-site empirical evaluation spanning 108 Indian landscapes and 12 NOAA USCRN buried soil-moisture stations (36 locked primary tests, bit-exact 0.0-diff CPU replay), we saw a wide practical gap between data being technically free and data being usable by state water offices, farming cooperatives, forestry teams, and regional universities without data-center GPUs.</p>
              <p>Today, extracting a single season of L-band backscatter and 12-to-36-day interferometric coherence over one 11 km block requires wrestling with 30 to 50 GB of raw HDF5 swaths or custom byte-range parsers (median 828.9 MiB and 425 CPU s per Indian tile in our archive). At the same time, our study shows that twelve deterministic arithmetic summaries (<code>NISAR_Stats_12D</code>) beat a 752,545-parameter self-supervised neural encoder on 11 of 12 real soil-moisture stations (0.1061 vs 0.1319 m&sup3;/m&sup3; mean station RMSE, Holm p = 0.00391) and, in our retrospective multi-sensor benchmark paired with frozen 10 m <code>TESSERA v2.0</code>, terrain, and pre-overpass meteorology, lower mean station RMSE from 0.1249 to 0.0893 m&sup3;/m&sup3; (0.0941 without modeled <code>GWETTOP</code>; descriptive pooled RMSE 0.0870 vs 0.1175 for official 200 m <code>L3_SME2</code> on identical quality-checked frames, n = 70). Our standalone open-source Python SDK (<a href="${SDK_REPO_URL}" target="_blank" rel="noopener">nisar-tessera-sdk</a>, AGPL-3.0-or-later) demonstrates this end-to-end: streaming one live 2026 pass over an Indian 0.1&deg; tile in 46.56 MiB with 0.0 float16 difference and exporting a ready-to-use 19.03 MiB 12-band Float32 COG paired with a validated <code>.geoplugin.json</code> manifest. All 48 processed benchmark sites are archived on <a href="${ZENODO_URL}" target="_blank" rel="noopener">Zenodo (${ZENODO_DOI})</a> for zero-credential offline replay, and the companion Algorithm Theoretical Basis Document (ATBD) and Level-3 seasonal COG specification preprint has been submitted to EarthArXiv (currently awaiting moderation).</p>
              <h3>Three Concrete, Low-Cost Public Data Releases We Respectfully Request</h3>
              <p><strong>1. Standard Level-3 Seasonal &amp; Annual 10 m <code>NISAR_Stats_12D</code> Cloud-Optimized GeoTIFFs (COGs):</strong> Publish pre-aggregated quarterly, monsoon-window (June 1 – October 15), and annual 12-band 10 m COGs snapped strictly to integer 10 m UTM tile grids (~15–20 MB per 0.1&deg; tile). Any district engineer or student could open cloud-piercing L-band radar in QGIS, a browser, or an offline smartphone in seconds.</p>
              <p><strong>2. Per-Pass COG or Zarr Mirrors of Five Core <code>L2_GCOV</code> &amp; <code>L2_GUNW</code> Layers:</strong> Expose <code>HHHH</code>, <code>HVHV</code>, <code>rtcGammaToSigmaFactor</code>, the pixel validity mask, and <code>GUNW coherenceMagnitude</code> as standard COGs or Zarr arrays so flood, cyclone, and crop-window teams can compute custom date windows without specialized HDF5 B-tree readers.</p>
              <p><strong>3. Open <code>.geoplugin.json</code> Tile-Boundary Manifests Across EO &amp; Foundation-Model Archives:</strong> Encourage public satellite archives and Earth foundation model publishers (including GeoTessera) to ship 16-field <code>.geoplugin.json</code> manifests enforcing integer 10 m UTM origin snapping, metric-preserving physical units (avoiding unit-sphere decibel erasure), explicit validity masks, and label-blind uniform-pixel site <code>ICC</code> diagnostics.</p>
              <p>Respectfully submitted by the undersigned farmers, district engineers, hydrologists, educators, students, researchers, and citizens,<br/><em>Initiated by Amit Kumar (k.a.m.i.t@protonmail.com) · Evidence &amp; Open Explorer: ${CANONICAL_URL}</em></p>
            </div>

            <div class="btn-row" style="margin-top:14px;">
              <button id="btn-share-copy" class="btn btn-primary">Copy Letter Link</button>
              <a id="btn-share-x" class="btn" target="_blank" rel="noopener">Share on X</a>
              <a id="btn-share-li" class="btn" target="_blank" rel="noopener">Share on LinkedIn</a>
              <a id="btn-share-wa" class="btn" target="_blank" rel="noopener">Share on WhatsApp</a>
              <a id="btn-share-mail" class="btn">Share via Email</a>
              <button id="btn-dl-letter-md" class="btn">Download Letter (.md)</button>
              <button id="btn-print-letter" class="btn">Print / Save PDF</button>
            </div>
          </div>

          <div>
            <div id="card-letter-sign" class="card">
              <div class="card-head">
                <h2>Sign This Open Letter</h2>
                <button class="btn-link-share" data-share-shortcut="sign-letter" title="Copy direct link to Sign the Open Letter">Copy Link</button>
              </div>
              <div class="stat-tile" style="margin-bottom:14px;">
                <div class="stat-label">Verified Signatures Recorded</div>
                <div id="letter-count" class="stat-value">Loading...</div>
                <div class="stat-note">Stored in Cloudflare D1 · Public wall or count-only choice respected</div>
              </div>

              <form id="form-letter-sign">
                <input class="hp-field" id="sig-hp" name="honeypot" type="text" tabindex="-1" autocomplete="off" />
                <div class="control-group" style="margin-bottom:10px;">
                  <label for="sig-name">Full Name *</label>
                  <input id="sig-name" type="text" required placeholder="Your name" />
                </div>
                <div class="control-group" style="margin-bottom:10px;">
                  <label for="sig-role">Background / Role *</label>
                  <select id="sig-role">
                    <option>Farmer / FPO / Gram Panchayat Member</option>
                    <option>District GIS / Agriculture / Water Engineer</option>
                    <option>Remote Sensing / Earth Science Researcher</option>
                    <option>Machine Learning / Open-Source Developer</option>
                    <option>Journalist / Policy / Civic Organization</option>
                    <option>Student / Educator</option>
                    <option>Citizen / Supporter</option>
                  </select>
                </div>
                <div class="control-group" style="margin-bottom:10px;">
                  <label for="sig-org">Organization, University, FPO, or District</label>
                  <input id="sig-org" type="text" placeholder="e.g. Krishi Vigyan Kendra, University, or Independent" />
                </div>
                <div class="control-group" style="margin-bottom:10px;">
                  <label for="sig-country">Country *</label>
                  <input id="sig-country" type="text" required placeholder="e.g. India, United States, Kenya" />
                </div>
                <div class="control-group" style="margin-bottom:10px;">
                  <label for="sig-comment">Optional Note (Why 10 m Seasonal COGs Matter to Your Work)</label>
                  <textarea id="sig-comment" rows="3" maxlength="400" placeholder="Optional short note (max 400 chars)"></textarea>
                </div>
                <label style="display:flex; align-items:center; gap:8px; font-size:13px; margin-bottom:12px; cursor:pointer;">
                  <input id="sig-public" type="checkbox" checked />
                  Display my name, role, and organization publicly on the signatory wall (uncheck for count-only privacy)
                </label>
                <button type="submit" class="btn btn-primary" style="width:100%; justify-content:center;">Sign Open Letter to NASA &amp; ISRO</button>
              </form>
              <div id="letter-status" class="status-msg" style="display:none;"></div>
            </div>

            <div class="card">
              <h3>Public Signatory Wall</h3>
              <div id="signatory-wall" style="max-height:360px; overflow-y:auto;"></div>
            </div>
          </div>
        </div>
      </section>

      <!-- TAB 5: 120-SITE, 36-TEST STUDY, PLANNER, & PUBLIC MEDIA PACK -->
      <section id="tab-study" class="tab-panel">
        <div id="card-scorecard" class="card">
          <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px;">
            <div>
              <h2 style="margin-bottom:4px;">Verified 120-Site, 36-Primary-Test Scorecard (0.0-Diff CPU Replay)</h2>
              <p class="lead" style="margin-bottom:0;">
                108 Indian landscapes (36 core + 72 Pan-India expansion) + 12 USCRN stations across 8 real public streams. 10/26 multi-sensor Holm wins + 1/4 H2 win, 0 losses.
              </p>
            </div>
            <div class="btn-row" style="margin:0;">
              <button id="btn-share-scorecard" class="btn-link-share" title="Copy direct link to current scorecard view">Copy Link</button>
              <button id="btn-view-plain" class="btn btn-primary">Plain-Language View</button>
              <button id="btn-view-tech" class="btn">All 36 Locked Tests (Technical)</button>
              <button id="btn-view-icc" class="btn">Empirical Site ICC Table (108 Sites)</button>
            </div>
          </div>
          <div id="scorecard-wrap" class="table-scroll" style="margin-top:14px;"></div>
        </div>

        <div id="card-advisor" class="card">
          <div class="card-head">
            <h2>Honest Task Suitability Advisor &amp; Hardware / Offline-Phone Planner</h2>
            <div class="btn-row" style="margin:0;">
              <button id="btn-share-advisor" class="btn-link-share" title="Copy direct link to this task advisory">Copy Advisor Link</button>
              <button id="btn-share-planner" class="btn-link-share" title="Copy direct link to this hardware planner estimate">Copy Planner Link</button>
            </div>
          </div>
          <div id="card-planner" class="grid-2">
            <div>
              <div class="control-group" style="margin-bottom:10px;">
                <label for="sel-usecase">Select Your Field or Research Goal</label>
                <select id="sel-usecase">
                  <option value="soil">5 cm Topsoil Moisture (Retrospective Multi-Plugin Benchmark)</option>
                  <option value="monsoon">Monsoon 0-S2 Cloud-Blackout Land Cover (Pan-India Confirmed)</option>
                  <option value="wc2bs">Full-Year 10 m Land Cover on Lightweight 2B-S Laptop Model</option>
                  <option value="canopy">3D Forest Canopy Height (GEDI RH100 Within-Site Ranking)</option>
                  <option value="jrc">Surface Water Regimes (JRC GSW v1.5, 1984–2024)</option>
                  <option value="coarse">Uncentred Coarse Weather / Altitude Layers (Class II)</option>
                  <option value="old_crop">Mapping 2026 Crops Using 2021-2022 Historical Labels (B = 2)</option>
                </select>
              </div>
              <div id="advisory-output" class="advisory-box go"></div>
            </div>
            <div>
              <div class="controls-bar" style="margin-bottom:10px;">
                <div class="control-group">
                  <label for="in-plan-km">Area Side Length (km)</label>
                  <input id="in-plan-km" type="number" min="1" max="150" value="11" />
                </div>
                <div class="control-group">
                  <label for="sel-plan-stack">Plugin Stack</label>
                  <select id="sel-plan-stack">
                    <option value="za_aw22" selected>ZeroAccount_AllWeather_22D (6.20 MiB mixed med., n=103, zero keys)</option>
                    <option value="za_fine32">ZeroAccount_Fine_32D (19.68 MiB mixed med., n=103, zero keys)</option>
                    <option value="nisar_fine38">GeoPlugin_Fine_38D with 2026 NISAR (828.9 MiB NISAR + zero-acct)</option>
                  </select>
                </div>
              </div>
              <div id="planner-stats" class="grid-2"></div>
              <div id="cli-preview" class="code-block" style="margin-top:10px;"></div>
            </div>
          </div>
        </div>

        <div id="card-deeplinks" class="card">
          <h2>Shareable Deep Links Directory (1-Click Copy)</h2>
          <p class="lead">
            Share direct links straight into any tab, interactive Marimo scenario, added-number filter, scorecard view, or the Open Letter.
          </p>
          <div id="deeplink-directory" class="deeplink-grid"></div>
        </div>

        <div id="card-media" class="card">
          <div class="card-head">
            <h2>Public Diagrams &amp; Animated Explainers (Free Under AGPL-3.0)</h2>
            <button class="btn-link-share" data-share-shortcut="media" title="Copy direct link to Public Diagrams & Animated Explainers">Copy Link</button>
          </div>
          <p class="lead">
            All 300-DPI diagrams and looping GIFs summarize the verified 120-site, 36-primary-test GeoPlugin &amp; NISAR-TESSERA study (AGPL-3.0-or-later).
          </p>
          <div class="grid-2" id="media-gallery"></div>
        </div>
      </section>
    </main>

    <footer>
      <div>Author: Amit Kumar (k.a.m.i.t@protonmail.com) · License: GNU AGPL-3.0-or-later · Companion NISAR ATBD &amp; Level-3 COG preprint submitted to EarthArXiv (awaiting moderation)</div>
      <div>Preprint: <a href="${PREPRINT_URL}" target="_blank" rel="noopener">EarthArXiv (${PREPRINT_DOI})</a> · NISAR SDK: <a href="${SDK_REPO_URL}" target="_blank" rel="noopener">amitportal/nisar-tessera-sdk</a> · 48-Site Data: <a href="${ZENODO_URL}" target="_blank" rel="noopener">Zenodo (${ZENODO_DOI})</a> · Explorer Code: <a href="https://github.com/amitportal/geoplugin-explorer" target="_blank" rel="noopener">amitportal/geoplugin-explorer</a> · Research Code: <a href="https://github.com/amitportal/geoplugin" target="_blank" rel="noopener">amitportal/geoplugin</a></div>
    </footer>
  `;
}

function setupAudienceLens(): (lens: LensId, silent?: boolean) => void {
  const btns = Array.from(document.querySelectorAll<HTMLButtonElement>('.lens-btn'));
  const note = document.getElementById('lens-note')!;
  const setLens = (k: LensId, silent = false) => {
    btns.forEach((x) => x.classList.toggle('active', (x.dataset.lens ?? 'all') === k));
    note.textContent = LENS_MESSAGES[k] ?? LENS_MESSAGES.all;
    routeState.lens = k;
    if (!silent) syncBrowserHash();
  };
  btns.forEach((b) => {
    b.addEventListener('click', () => setLens((b.dataset.lens ?? 'all') as LensId));
  });
  return setLens;
}

function setupTabs(onTabChange: (tabId: TabId, silent: boolean) => void): (tabId: TabId, silent?: boolean) => void {
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>('.tab-btn'));
  const panels = Array.from(document.querySelectorAll<HTMLElement>('.tab-panel'));

  const activate = (target: TabId, silent = false) => {
    buttons.forEach((b) => {
      const active = b.dataset.tab === target;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    panels.forEach((p) => {
      p.classList.toggle('active', p.id === `tab-${target}`);
    });
    routeState.tab = target;
    onTabChange(target, silent);
    if (!silent) {
      routeState.section = undefined;
      syncBrowserHash();
    }
  };

  buttons.forEach((btn) => btn.addEventListener('click', () => activate(btn.dataset.tab as TabId)));
  return activate;
}

interface PhysicsTabController {
  applyRoute: (r: ExplorerRouteState) => void;
}

function initPhysicsAnd3DTab(
  openMarimoWithState: (patch: Partial<ExplorerRouteState>) => void,
): PhysicsTabController {
  // 1. 3D Tile-Boundary Stack
  const cv3d = document.getElementById('cv-3d-stack') as HTMLCanvasElement;
  const slExplode = document.getElementById('sl-3d-explode') as HTMLInputElement;
  const valExplode = document.getElementById('val-3d-explode')!;
  slExplode.addEventListener('input', () => {
    valExplode.textContent = `${slExplode.value}%`;
  });
  create3DTileBoundaryStackSim(cv3d, () => ({
    explode: Number(slExplode.value) / 100,
    showLband: (document.getElementById('chk-3d-lband') as HTMLInputElement).checked,
    showTerrain: (document.getElementById('chk-3d-terrain') as HTMLInputElement).checked,
    showThermal: (document.getElementById('chk-3d-thermal') as HTMLInputElement).checked,
    iccProjected: (document.getElementById('chk-3d-icc') as HTMLInputElement).checked,
    showTraffic: (document.getElementById('chk-3d-traffic') as HTMLInputElement).checked,
    monsoonCloud: (document.getElementById('chk-3d-cloud') as HTMLInputElement).checked,
    autoSpin: (document.getElementById('chk-3d-spin') as HTMLInputElement).checked,
  }));

  // 2. 3D Embedding Space Morph Visualizer + Interactive Added-Number Filter
  const cvEmbed = document.getElementById('cv-3d-embed') as HTMLCanvasElement;
  const selRegime = document.getElementById('sel-3d-regime') as HTMLSelectElement;
  const selSite = document.getElementById('sel-3d-site') as HTMLSelectElement;
  const selStream = document.getElementById('sel-3d-stream') as HTMLSelectElement;
  const selChannel = document.getElementById('sel-3d-channel') as HTMLSelectElement;
  const selColor = document.getElementById('sel-3d-color') as HTMLSelectElement;
  const slMorph = document.getElementById('sl-3d-morph') as HTMLInputElement;
  const valMorph = document.getElementById('val-3d-morph')!;
  const slMinPct = document.getElementById('sl-3d-minpct') as HTMLInputElement;
  const slMaxPct = document.getElementById('sl-3d-maxpct') as HTMLInputElement;
  const valPct = document.getElementById('val-3d-pct')!;
  const readoutEl = document.getElementById('embed-filter-readout')!;

  if (verifiedSample) {
    verifiedSample.landscapes.forEach((sc) => {
      const opt = document.createElement('option');
      opt.value = sc.site_id;
      opt.textContent = `${sc.region} (${sc.state})`;
      selSite.appendChild(opt);
    });
  }

  const populateChannelOptions = (preferred?: string) => {
    const chNames = verifiedSample?.plugin_za32_channel_names ?? ['alos_rvi_l'];
    const streamKey = (selStream.value as keyof typeof STREAM_CHANNEL_RANGES) || 'all';
    const [startIdx, endIdx] = STREAM_CHANNEL_RANGES[streamKey] ?? [0, chNames.length];
    const isMonsoon = selRegime.value === 'monsoon';
    const effectiveStart = isMonsoon && streamKey === 'all' ? 10 : startIdx;
    const prev = preferred ?? selChannel.value;
    selChannel.innerHTML = '';
    for (let i = effectiveStart; i < Math.min(endIdx, chNames.length); i++) {
      const cname = chNames[i];
      const icc = verifiedSample?.pan_india_48train_icc_per_channel?.[i];
      const opt = document.createElement('option');
      opt.value = cname;
      opt.textContent = icc !== undefined ? `${cname} (ICC ${icc.toFixed(2)})` : cname;
      selChannel.appendChild(opt);
    }
    const available = Array.from(selChannel.options).map((o) => o.value);
    if (prev && available.includes(prev)) {
      selChannel.value = prev;
    } else if (isMonsoon && available.includes('alos_rvi_l')) {
      selChannel.value = 'alos_rvi_l';
    } else if (available.includes('twi_proxy_norm')) {
      selChannel.value = 'twi_proxy_norm';
    } else if (available.length > 0) {
      selChannel.value = available[0];
    }
  };

  populateChannelOptions('alos_rvi_l');

  const getFiltered3DState = () => {
    if (!verifiedSample) {
      return { points: [] as Embedding3DPoint[], footerNote: 'Loading verified pixels...' };
    }
    const isMon = selRegime.value === 'monsoon';
    const isJrc = selRegime.value === 'jrc';
    const siteFilter = selSite.value;
    const chNames = verifiedSample.plugin_za32_channel_names;
    const chIdx = Math.max(0, chNames.indexOf(selChannel.value));
    const chName = chNames[chIdx] ?? 'alos_rvi_l';
    const minP = Math.min(Number(slMinPct.value), Number(slMaxPct.value));
    const maxP = Math.max(Number(slMinPct.value), Number(slMaxPct.value));

    const pool = siteFilter === 'all'
      ? verifiedSample.pixels
      : verifiedSample.pixels.filter((px) => px.site_id === siteFilter);

    const vals = pool.map((px) => px.plugin_za32[chIdx] ?? 0);
    const sorted = [...vals].sort((a, b) => a - b);
    const pctAt = (p: number) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.floor((p / 100) * (sorted.length - 1))))] ?? 0;
    const vLo = pctAt(minP);
    const vHi = pctAt(maxP);
    const vMin = sorted[0] ?? 0;
    const vMax = sorted[sorted.length - 1] ?? 1;
    const span = Math.max(vMax - vMin, 1e-6);
    const colorByChannel = selColor.value === 'channel';

    let activeCount = 0;
    let sumActive = 0;
    const classCounts = new Map<string, number>();

    const points: Embedding3DPoint[] = pool.map((px, i) => {
      const v = vals[i];
      const inRange = v >= vLo - 1e-12 && v <= vHi + 1e-12;
      const lbl = isJrc ? px.jrc_class : px.worldcover_label;
      if (inRange) {
        activeCount++;
        sumActive += v;
        classCounts.set(lbl, (classCounts.get(lbl) ?? 0) + 1);
      }
      return {
        base: isMon ? px.pca3_monsoon_base : px.pca3_wc_base,
        fused: isMon ? px.pca3_monsoon_fused : px.pca3_wc_fused,
        label: lbl,
        color: colorByChannel ? colorHeatmapRgb((v - vMin) / span) : undefined,
        dimmed: !inRange,
      };
    });

    const iccVal = verifiedSample.pan_india_48train_icc_per_channel?.[chIdx] ?? 0;
    const isProj = (verifiedSample.pan_india_48train_projected_indices ?? []).includes(chIdx);
    const topClasses = Array.from(classCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([k, n]) => `${k} (${n})`)
      .join(', ');
    const meanActive = activeCount > 0 ? sumActive / activeCount : 0;
    const help = CHANNEL_SHORT_HELP[chName] ?? 'Physical / activity feature attached on 10 m UTM grid.';

    readoutEl.innerHTML =
      `<strong>Added Number <code>${chName}</code></strong> (48-train site ICC = <strong>${iccVal.toFixed(3)}</strong> · ${isProj ? 'Centred by ChannelICCProjector' : 'Kept direct in physical units'}) — ${help}<br/>` +
      `<strong>Active Slice (${minP}%–${maxP}%):</strong> <code>${activeCount}/${pool.length}</code> pixels in range [<code>${vLo.toFixed(3)}</code>, <code>${vHi.toFixed(3)}</code>], mean = <code>${meanActive.toFixed(3)}</code> · Top classes in slice: ${topClasses || 'None'}.`;

    return {
      points,
      footerNote: `${activeCount}/${pool.length} pixels in ${chName} [${minP}%–${maxP}%] · ${colorByChannel ? 'Blue=low, Teal=mid, Amber=high' : 'Colored by ground-truth class'} · Drag to rotate`,
    };
  };

  let cached3D = getFiltered3DState();
  const refresh3DFilter = (syncHash = true) => {
    const lo = Math.min(Number(slMinPct.value), Number(slMaxPct.value));
    const hi = Math.max(Number(slMinPct.value), Number(slMaxPct.value));
    valMorph.textContent = `${slMorph.value}%`;
    valPct.textContent = `${lo}% – ${hi}%`;
    cached3D = getFiltered3DState();
    if (syncHash) {
      syncBrowserHash({
        tab: 'physics',
        regime: selRegime.value as 'monsoon' | 'wc' | 'jrc',
        morph: Number(slMorph.value),
        site: selSite.value,
        stream: selStream.value as 'all' | 'terrain' | 'traffic' | 'alos' | 'thermal',
        channel: selChannel.value,
        colorBy: selColor.value as 'label' | 'channel',
        minPct: lo,
        maxPct: hi,
      });
    }
  };

  selRegime.addEventListener('change', () => {
    populateChannelOptions();
    refresh3DFilter(true);
  });
  selStream.addEventListener('change', () => {
    populateChannelOptions();
    refresh3DFilter(true);
  });
  [selSite, selChannel, selColor, slMorph, slMinPct, slMaxPct].forEach((el) => {
    el.addEventListener('input', () => refresh3DFilter(true));
  });

  create3DEmbeddingMorphSim(cvEmbed, () => ({
    points: cached3D.points,
    morph: Number(slMorph.value) / 100,
    autoSpin: true,
    regimeLabel:
      selRegime.value === 'monsoon'
        ? '0-S2 Monsoon Cloud Blackout (All-Weather 22D)'
        : selRegime.value === 'jrc'
          ? 'Surface Water Regimes (JRC 1984-2024)'
          : 'Full-Year Land Cover (2B-S + Fine 32D)',
    footerNote: cached3D.footerNote,
  }));

  document.getElementById('btn-animate-morph')!.addEventListener('click', () => {
    let cur = 0;
    const step = () => {
      slMorph.value = String(cur);
      valMorph.textContent = `${cur}%`;
      cur += 2;
      if (cur <= 100) requestAnimationFrame(step);
      else refresh3DFilter(true);
    };
    requestAnimationFrame(step);
  });

  document.getElementById('btn-share-3d-embed')!.addEventListener('click', (ev) => {
    copyShareUrlWithFeedback(ev.currentTarget as HTMLButtonElement, {
      tab: 'physics',
      section: 'card-3d-embed',
      lens: routeState.lens,
      regime: selRegime.value as 'monsoon' | 'wc' | 'jrc',
      morph: Number(slMorph.value),
      site: selSite.value,
      stream: selStream.value as 'all' | 'terrain' | 'traffic' | 'alos' | 'thermal',
      channel: selChannel.value,
      colorBy: selColor.value as 'label' | 'channel',
      minPct: Math.min(Number(slMinPct.value), Number(slMaxPct.value)),
      maxPct: Math.max(Number(slMinPct.value), Number(slMaxPct.value)),
    });
  });

  document.getElementById('btn-jump-marimo')!.addEventListener('click', () => {
    const mappedScenario: MarimoScenarioId =
      selRegime.value === 'monsoon'
        ? 'monsoon_0s2'
        : selRegime.value === 'jrc'
          ? 'jrc_water'
          : selStream.value === 'thermal'
            ? 'thermal_icc'
            : selStream.value === 'terrain' || selStream.value === 'alos'
              ? 'canopy_terrain'
              : 'worldcover_2bs';
    openMarimoWithState({
      scenario: mappedScenario,
      marimoChannel: selChannel.value,
      marimoColorBy: selColor.value === 'channel' ? 'channel' : 'label',
      showCode: false,
    });
  });

  // 3. 3-Satellite Cloud & Canopy Sim
  const slCloud = document.getElementById('sl-cloud') as HTMLInputElement;
  const slCanopy = document.getElementById('sl-canopy') as HTMLInputElement;
  const slMoisture = document.getElementById('sl-moisture') as HTMLInputElement;
  const updateLabels = () => {
    document.getElementById('val-cloud')!.textContent = `${slCloud.value}%`;
    document.getElementById('val-canopy')!.textContent = `${slCanopy.value}%`;
    document.getElementById('val-moisture')!.textContent = `${(Number(slMoisture.value) / 100).toFixed(2)} m³/m³`;
  };
  [slCloud, slCanopy, slMoisture].forEach((el) => el.addEventListener('input', updateLabels));
  updateLabels();
  createCloudCanopySim(document.getElementById('cv-cloud-canopy') as HTMLCanvasElement, () => ({
    cloudCover: Number(slCloud.value) / 100,
    canopyDensity: Number(slCanopy.value) / 100,
    soilMoisture: Number(slMoisture.value) / 100,
  }));

  // 4. Village 200 m vs 10 m grid
  const cvGrid = document.getElementById('cv-village-grid') as HTMLCanvasElement;
  const btn200 = document.getElementById('btn-grid-200m') as HTMLButtonElement;
  const btn10 = document.getElementById('btn-grid-10m') as HTMLButtonElement;
  const slBoost = document.getElementById('sl-soil-boost') as HTMLInputElement;
  let show10m = true;
  const redrawGrid = () => {
    const boost = Number(slBoost.value) / 100;
    document.getElementById('val-soil-boost')!.textContent = `${boost >= 0 ? '+' : ''}${boost.toFixed(2)} m³/m³`;
    const res = drawVillageGridCanvas(cvGrid, show10m, boost);
    document.getElementById('village-grid-readout')!.textContent = show10m
      ? `Showing 400 separate 10 m pixels (mean ${res.avg.toFixed(3)} m³/m³). Individual wet paddy, ponds, and dry plots stay distinct.`
      : `Showing 1 coarse 200 m pixel average (${res.avg.toFixed(3)} m³/m³) blurring 4 hectares (~10 acres).`;
    btn10.classList.toggle('btn-primary', show10m);
    btn200.classList.toggle('btn-primary', !show10m);
  };
  btn200.addEventListener('click', () => { show10m = false; redrawGrid(); });
  btn10.addEventListener('click', () => { show10m = true; redrawGrid(); });
  slBoost.addEventListener('input', redrawGrid);
  redrawGrid();

  // 5. 12-pass timeline
  const cvTime = document.getElementById('cv-timeline') as HTMLCanvasElement;
  const slDay = document.getElementById('sl-event-day') as HTMLInputElement;
  const redrawTime = () => {
    const day = Number(slDay.value);
    document.getElementById('val-event-day')!.textContent = `Day ${day}`;
    const stats = drawTwelvePassTimeline(cvTime, day);
    document.getElementById('timeline-readout')!.textContent = `Seasonal summaries: Mean HHHH = ${stats.meanHhhhDb.toFixed(2)} dB | Median coherence = ${stats.medianCoh.toFixed(2)} | Sharpest disturbance min = ${stats.minCoh.toFixed(2)}.`;
  };
  slDay.addEventListener('input', redrawTime);
  redrawTime();

  // 6. All 8 Plugin Streams + 12 NISAR cards
  const streamGrid = document.getElementById('stream-grid')!;
  const chDetail = document.getElementById('channel-detail')!;
  vizSpecs.plugin_streams.forEach((st) => {
    const btn = document.createElement('button');
    btn.className = 'channel-card';
    const tagCls = st.max_icc < 0.5 ? 'pass' : st.support_m >= 1000 ? 'coarse' : 'gunw';
    btn.innerHTML = `
      <span class="channel-tag ${tagCls}">${st.channels}D · ${st.support_m} m · ${st.zero_account ? 'Zero Account' : 'NASA Token'}</span>
      <div style="font-weight:700; font-size:13.5px; margin-bottom:3px;">${st.id}</div>
      <div style="font-size:12px; color:var(--muted);">Mean/Max ICC: ${st.mean_icc.toFixed(3)} / ${st.max_icc.toFixed(3)} · ${st.median_dl_mib} MiB/site</div>
    `;
    btn.addEventListener('click', () => {
      chDetail.innerHTML = `
        <strong>${st.id}</strong> (${st.spatial_class} · Support ${st.support_m} m · ${st.zero_account ? 'Zero-Account Public Stream' : 'NASA Earthdata / Shared Test-Case Proxy'})<br/>
        <strong>Empirical 108-Site ICC:</strong> mean = ${st.mean_icc.toFixed(3)}, max = ${st.max_icc.toFixed(3)} (${st.max_icc < 0.5 ? 'PASSES direct attachment bound < 0.50' : 'Route high-ICC channels through ChannelICCProjector or causal forcing'})<br/>
        <strong>What it contributes:</strong> ${st.plain_summary}
      `;
    });
    streamGrid.appendChild(btn);
  });

  const chGrid = document.getElementById('channel-grid')!;
  const selectChannel = (idx: number) => {
    const ch = vizSpecs.twelve_numbers[idx];
    Array.from(chGrid.children).forEach((el, i) => el.classList.toggle('selected', i === idx));
    chDetail.innerHTML = `
      <strong>NISAR Channel ${ch.index + 1}: ${ch.plain_name}</strong> (<code>${ch.code}</code> · ${ch.group})<br/>
      <strong>Formula:</strong> ${ch.formula_plain}<br/>
      <strong>Physical meaning:</strong> ${ch.what_it_sees}
    `;
  };
  vizSpecs.twelve_numbers.forEach((ch, idx) => {
    const btn = document.createElement('button');
    btn.className = 'channel-card';
    btn.innerHTML = `
      <span class="channel-tag ${ch.group.startsWith('GUNW') ? 'gunw' : ''}">#${ch.index + 1} · ${ch.group.split(' ')[0]}</span>
      <div style="font-weight:700; font-size:13.2px; margin-bottom:3px;">${ch.plain_name}</div>
      <div style="font-size:11.8px; color:var(--muted);">${ch.formula_plain}</div>
    `;
    btn.addEventListener('click', () => selectChannel(idx));
    chGrid.appendChild(btn);
  });
  selectChannel(0);

  return {
    applyRoute(r: ExplorerRouteState) {
      if (r.regime) selRegime.value = r.regime;
      if (r.stream) selStream.value = r.stream;
      populateChannelOptions(r.channel);
      if (r.site && Array.from(selSite.options).some((o) => o.value === r.site)) {
        selSite.value = r.site;
      }
      if (r.colorBy) selColor.value = r.colorBy;
      if (r.morph !== undefined) slMorph.value = String(r.morph);
      if (r.minPct !== undefined) slMinPct.value = String(r.minPct);
      if (r.maxPct !== undefined) slMaxPct.value = String(r.maxPct);
      refresh3DFilter(false);
    },
  };
}

function drawWorkbenchPreview(): void {
  const canvas = document.getElementById('cv-wb-preview') as HTMLCanvasElement;
  const ctx = canvas.getContext('2d')!;
  const sel = document.getElementById('sel-preview-band') as HTMLSelectElement;
  const legendEl = document.getElementById('wb-legend')!;
  const W = canvas.width;
  const H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  legendEl.innerHTML = '';

  if (wbState.mode === 'grid') {
    const choice = sel.value;
    const cellW = W / wbState.width;
    const cellH = H / wbState.height;

    if (choice === 'similarity' && wbState.similarityScores) {
      for (let r = 0; r < wbState.height; r++) {
        for (let c = 0; c < wbState.width; c++) {
          const idx = r * wbState.width + c;
          const v = (wbState.similarityScores[idx] + 1) / 2;
          const [rr, gg, bb] = colorRampTealAmber(v);
          ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
          ctx.fillRect(c * cellW, r * cellH, cellW + 0.5, cellH + 0.5);
        }
      }
      if (wbState.queryPixelIdx !== undefined) {
        const qr = Math.floor(wbState.queryPixelIdx / wbState.width);
        const qc = wbState.queryPixelIdx % wbState.width;
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(qc * cellW, qr * cellH, cellW, cellH);
      }
      legendEl.textContent = 'Cosine similarity to double-clicked pixel (red box = query pixel; darker teal = closer physical/embedding match).';
      return;
    }

    if (choice === 'kmeans' && wbState.kmeansClusters) {
      for (let r = 0; r < wbState.height; r++) {
        for (let c = 0; c < wbState.width; c++) {
          const cid = wbState.kmeansClusters[r * wbState.width + c];
          ctx.fillStyle = CLASS_COLORS[cid % CLASS_COLORS.length];
          ctx.fillRect(c * cellW, r * cellH, cellW + 0.5, cellH + 0.5);
        }
      }
      legendEl.textContent = 'Seeded K-means auto-clusters (seed = 42, 4 unsupervised habitat/surface clusters computed locally).';
      return;
    }

    if (choice === 'pred' && wbState.predictedLabelsGrid && wbState.classPalette) {
      for (let r = 0; r < wbState.height; r++) {
        for (let c = 0; c < wbState.width; c++) {
          const cls = wbState.predictedLabelsGrid[r * wbState.width + c];
          ctx.fillStyle = wbState.classPalette[cls] ?? '#64748b';
          ctx.fillRect(c * cellW, r * cellH, cellW + 0.5, cellH + 0.5);
        }
      }
      Object.entries(wbState.classPalette).forEach(([cls, color]) => {
        const item = document.createElement('span');
        item.className = 'legend-item';
        item.innerHTML = `<span class="legend-swatch" style="background:${color};"></span>${cls}`;
        legendEl.appendChild(item);
      });
      return;
    }

    const bIdx = Math.max(0, Math.min(wbState.bands.length - 1, Number(choice) || 0));
    const band = wbState.bands[bIdx];
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < band.length; i++) {
      if (band[i] < lo) lo = band[i];
      if (band[i] > hi) hi = band[i];
    }
    const span = hi - lo > 1e-6 ? hi - lo : 1.0;
    for (let r = 0; r < wbState.height; r++) {
      for (let c = 0; c < wbState.width; c++) {
        const v = (band[r * wbState.width + c] - lo) / span;
        const [rr, gg, bb] = colorRampTealAmber(v);
        ctx.fillStyle = `rgb(${rr},${gg},${bb})`;
        ctx.fillRect(c * cellW, r * cellH, cellW + 0.5, cellH + 0.5);
      }
    }
    legendEl.textContent = `Band ${bIdx + 1} (${wbState.bandNames[bIdx] ?? 'band'}): min = ${lo.toFixed(3)}, max = ${hi.toFixed(3)} · Double-click any cell for instant cosine similarity search.`;
    return;
  }

  // Points scatter (Observed vs Predicted or Feature 0 vs Feature 1)
  const padL = 54, padR = 24, padT = 24, padB = 40;
  const pw = W - padL - padR;
  const ph = H - padT - padB;
  const isReg = wbState.taskKind === 'regression';
  const xs = wbState.rows.map((r) => (isReg ? Number(r.observed ?? 0) : r.features[0] ?? 0));
  const ys = wbState.rows.map((r) => (isReg ? Number(r.predicted ?? 0) : r.features[Math.min(8, r.features.length - 1)] ?? 0));
  const lo = Math.min(...xs, ...ys) - 0.02;
  const hi = Math.max(...xs, ...ys) + 0.02;

  ctx.strokeStyle = '#cbd5e1';
  ctx.strokeRect(padL, padT, pw, ph);
  if (isReg) {
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(padL, padT + ph);
    ctx.lineTo(padL + pw, padT);
    ctx.stroke();
    ctx.restore();
  }
  xs.forEach((xv, i) => {
    const px = padL + ((xv - lo) / Math.max(hi - lo, 1e-6)) * pw;
    const py = padT + ph - ((ys[i] - lo) / Math.max(hi - lo, 1e-6)) * ph;
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.arc(px, py, 4.2, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.fillStyle = '#14181f';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(isReg ? 'Observed 5 cm Soil Moisture (m³/m³)' : 'Feature 0', padL + pw / 2, H - 12);
  ctx.save();
  ctx.translate(16, padT + ph / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillText(isReg ? 'Cross-Validated Prediction (m³/m³)' : 'Feature 8', 0, 0);
  ctx.restore();
}

function renderWorkbenchResults(auditHtml: string): void {
  const card = document.getElementById('wb-results')!;
  if (wbState.mode === 'none') {
    card.style.display = 'none';
    return;
  }
  card.style.display = 'block';
  document.getElementById('wb-result-title')!.textContent = wbState.title;
  document.getElementById('wb-audit-box')!.innerHTML = auditHtml;

  document.getElementById('wb-metrics')!.innerHTML = `
    <div class="stat-tile">
      <div class="stat-label">Locations / Pixels</div>
      <div class="stat-value">${wbState.rows.length.toLocaleString()}</div>
      <div class="stat-note">${wbState.mode === 'grid' ? `${wbState.width} &times; ${wbState.height} grid` : 'Verified point cohort'}</div>
    </div>
    <div class="stat-tile">
      <div class="stat-label">Feature Vector</div>
      <div class="stat-value">${wbState.featureDim}-D</div>
      <div class="stat-note">${wbState.bandNames.length} inspectable channels</div>
    </div>
    <div class="stat-tile">
      <div class="stat-label">Local Validation</div>
      <div class="stat-value" style="font-size:15px;">${wbState.metricSummary}</div>
      <div class="stat-note">Zero server ML compute</div>
    </div>
    <div class="stat-tile">
      <div class="stat-label">Compiled Artifact</div>
      <div class="stat-value" style="font-size:15px; color:var(--teal);">${wbState.compiledWeights ? `${(wbState.compiledWeights.safetensorsBytes / 1024).toFixed(1)} KB .safetensors` : wbState.manifest ? wbState.manifest.crs : 'Local Array'}</div>
      <div class="stat-note">Ready for QGIS / edge offline use</div>
    </div>
  `;

  (document.getElementById('btn-dl-tif') as HTMLButtonElement).disabled = wbState.mode !== 'grid' || wbState.bands.length === 0;
  (document.getElementById('btn-dl-manifest') as HTMLButtonElement).disabled = !wbState.manifest;
  (document.getElementById('btn-dl-safetensors') as HTMLButtonElement).disabled = !wbState.compiledWeights;

  const selPreview = document.getElementById('sel-preview-band') as HTMLSelectElement;
  selPreview.innerHTML = '';
  if (wbState.mode === 'grid') {
    if (wbState.similarityScores) {
      const o = document.createElement('option');
      o.value = 'similarity';
      o.textContent = 'Double-Click Cosine Similarity Heatmap';
      selPreview.appendChild(o);
    }
    if (wbState.kmeansClusters) {
      const o = document.createElement('option');
      o.value = 'kmeans';
      o.textContent = 'Seeded K-Means Habitat Clusters (k = 4)';
      selPreview.appendChild(o);
    }
    if (wbState.predictedLabelsGrid) {
      const o = document.createElement('option');
      o.value = 'pred';
      o.textContent = 'Predicted Land Cover Map (Local Probe)';
      selPreview.appendChild(o);
    }
    wbState.bandNames.forEach((bn, idx) => {
      const o = document.createElement('option');
      o.value = String(idx);
      o.textContent = `Band ${idx + 1}: ${bn}`;
      selPreview.appendChild(o);
    });
  } else {
    const o = document.createElement('option');
    o.value = 'scatter';
    o.textContent = wbState.taskKind === 'regression' ? 'Observed vs Cross-Validated Scatter' : 'Feature Scatter';
    selPreview.appendChild(o);
  }
  drawWorkbenchPreview();

  const sample = wbState.rows.slice(0, 12);
  document.getElementById('wb-table-wrap')!.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>ID</th>
          <th>Lon, Lat</th>
          <th>${wbState.bandNames[0] ?? 'Ch 1'}</th>
          <th>${wbState.bandNames[1] ?? 'Ch 2'}</th>
          <th>Observed</th>
          <th>Predicted</th>
        </tr>
      </thead>
      <tbody>
        ${sample
          .map(
            (r) => `
          <tr>
            <td><strong>${r.id}</strong></td>
            <td>${r.lon.toFixed(3)}, ${r.lat.toFixed(3)}</td>
            <td>${(r.features[0] ?? 0).toFixed(3)}</td>
            <td>${(r.features[1] ?? 0).toFixed(3)}</td>
            <td>${r.observed ?? '—'}</td>
            <td><strong>${r.predicted ?? '—'}</strong></td>
          </tr>
        `,
          )
          .join('')}
      </tbody>
    </table>
  `;
}

function getCurrentCredentialConfig(): UserCredentialConfig {
  const mode = (document.getElementById('sel-cred-mode') as HTMLSelectElement).value as CredentialMode;
  return {
    mode,
    nasaEarthdataToken: (document.getElementById('in-byok-nasa') as HTMLInputElement).value.trim() || undefined,
    geeOAuthToken: (document.getElementById('in-byok-gee') as HTMLInputElement).value.trim() || undefined,
    geeProjectId: (document.getElementById('in-byok-gee-proj') as HTMLInputElement).value.trim() || undefined,
    customStacToken: (document.getElementById('in-byok-stac') as HTMLInputElement).value.trim() || undefined,
    userAcknowledgedPolicy: (document.getElementById('chk-ack-shared') as HTMLInputElement).checked,
    optOutSharingRequested: (document.getElementById('chk-optout-share') as HTMLInputElement).checked,
  };
}

function updatePolicyBannerUI(): void {
  const cfg = getCurrentCredentialConfig();
  const byokFields = document.getElementById('byok-fields')!;
  const wrapAck = document.getElementById('wrap-ack-shared')!;
  const wrapOptOut = document.getElementById('wrap-optout-share')!;
  const chkOptOut = document.getElementById('chk-optout-share') as HTMLInputElement;
  const banner = document.getElementById('policy-banner')!;

  byokFields.style.display = cfg.mode === 'byok' ? 'grid' : 'none';
  wrapAck.style.display = cfg.mode === 'shared_nasa_test' ? 'block' : 'none';

  if (cfg.mode === 'shared_nasa_test') {
    chkOptOut.checked = false;
    chkOptOut.disabled = true;
    wrapOptOut.style.opacity = '0.55';
    banner.className = 'policy-banner shared';
    banner.innerHTML = `<strong>Policy Notice — Platform Shared NASA Test-Case Credentials:</strong> All data processing runs 100% locally on your machine via browser/WASM. Because this test mode uses our shared NASA credentials via our bounded byte-range proxy, your <strong>final processed summary tile, <code>.geoplugin.json</code> manifest, and accuracy metrics will be integrated automatically into this platform and <code>amitportal/geoplugin-explorer</code> on GitHub by default</strong> (opt-out is disabled in shared-key mode).`;
  } else if (cfg.mode === 'byok') {
    chkOptOut.disabled = false;
    wrapOptOut.style.opacity = '1';
    banner.className = 'policy-banner byok';
    banner.innerHTML = `<strong>Policy Notice — Bring Your Own Credentials (NASA / GEE / STAC):</strong> Your tokens stay strictly inside your browser RAM and are never transmitted to our storage endpoints. By default, your <strong>final processed summaries and manifests are contributed to our platform</strong> so we can keep improving open GeoPlugin bounds — OR check the box below to keep your analysis 100% private on your device.`;
  } else {
    chkOptOut.disabled = false;
    wrapOptOut.style.opacity = '1';
    banner.className = 'policy-banner zero';
    banner.innerHTML = `<strong>Zero-Account Public Mode:</strong> Streams public Copernicus DEM, OpenStreetMap, and NASA POWER directly to your browser with zero keys. Contributing final processed summaries to the open catalog is ON by default; check below if you prefer local-only execution.`;
  }
}

async function refreshCommunityCatalog(): Promise<void> {
  const wrap = document.getElementById('catalog-wrap')!;
  const localRaw = localStorage.getItem('geoplugin_local_contributions');
  const localItems: Record<string, string>[] = localRaw ? JSON.parse(localRaw) : [];

  let remoteItems: Record<string, string>[] = [];
  try {
    const res = await fetch(`${getApiBase()}/api/v1/contributions`);
    if (res.ok) {
      const js = (await res.json()) as { contributions?: Record<string, string>[] };
      remoteItems = js.contributions ?? [];
    }
  } catch {
    // Graceful offline preview fallback
  }

  const combined = [...remoteItems, ...localItems];
  if (combined.length === 0) {
    wrap.innerHTML = `<div class="status-msg">No community region runs recorded yet in this session. Process a region above to see its <code>.geoplugin.json</code> manifest and bounds audit appear here automatically.</div>`;
    return;
  }

  wrap.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Date (UTC)</th>
          <th>Region &amp; CRS</th>
          <th>Mode</th>
          <th>Contributor</th>
          <th>GitHub / Status</th>
        </tr>
      </thead>
      <tbody>
        ${combined
          .slice(0, 20)
          .map(
            (c) => `
          <tr>
            <td>${String(c.created_at ?? '').slice(0, 16).replace('T', ' ')}</td>
            <td><strong>${c.region_name ?? 'Region'}</strong><br/><small>${c.utm_crs ?? ''}</small></td>
            <td><span class="pill pill-ok">${c.credential_mode ?? 'zero_account_opt_in'}</span></td>
            <td>${c.contributor_label ?? 'Community'}</td>
            <td>${c.github_commit_url ? `<a href="${c.github_commit_url}" target="_blank" rel="noopener">GitHub Commit &nearr;</a>` : 'Stored locally / D1 ready'}</td>
          </tr>
        `,
          )
          .join('')}
      </tbody>
    </table>
  `;
}

function initWorkbenchTab(): void {
  const statusEl = document.getElementById('wb-status')!;
  const selCred = document.getElementById('sel-cred-mode') as HTMLSelectElement;
  const selPreview = document.getElementById('sel-preview-band') as HTMLSelectElement;
  selPreview.addEventListener('change', drawWorkbenchPreview);
  selCred.addEventListener('change', updatePolicyBannerUI);
  updatePolicyBannerUI();

  document.querySelectorAll<HTMLButtonElement>('.region-preset').forEach((btn) => {
    btn.addEventListener('click', () => {
      const [x0, y0, x1, y1] = btn.dataset.bbox!.split(',');
      (document.getElementById('reg-name') as HTMLInputElement).value = btn.dataset.name!;
      (document.getElementById('reg-min-lon') as HTMLInputElement).value = x0;
      (document.getElementById('reg-min-lat') as HTMLInputElement).value = y0;
      (document.getElementById('reg-max-lon') as HTMLInputElement).value = x1;
      (document.getElementById('reg-max-lat') as HTMLInputElement).value = y1;
    });
  });

  document.getElementById('btn-purge-keys')!.addEventListener('click', () => {
    ['in-byok-nasa', 'in-byok-gee', 'in-byok-gee-proj', 'in-byok-stac'].forEach((id) => {
      (document.getElementById(id) as HTMLInputElement).value = '';
    });
    statusEl.textContent = 'Cleared all personal tokens from browser RAM.';
  });

  // Double-click cosine similarity search on preview canvas (TEE-style + GeoPlugin)
  const cvPreview = document.getElementById('cv-wb-preview') as HTMLCanvasElement;
  cvPreview.addEventListener('dblclick', (ev) => {
    if (wbState.mode !== 'grid' || wbState.rows.length === 0) return;
    const rect = cvPreview.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * wbState.width;
    const y = ((ev.clientY - rect.top) / rect.height) * wbState.height;
    const c = Math.max(0, Math.min(wbState.width - 1, Math.floor(x)));
    const r = Math.max(0, Math.min(wbState.height - 1, Math.floor(y)));
    const qIdx = r * wbState.width + c;
    wbState.queryPixelIdx = qIdx;
    wbState.similarityScores = cosineSimilaritySearch(
      wbState.rows.map((row) => row.features),
      qIdx,
    );
    renderWorkbenchResults(document.getElementById('wb-audit-box')!.innerHTML);
    (document.getElementById('sel-preview-band') as HTMLSelectElement).value = 'similarity';
    drawWorkbenchPreview();
  });

  // Seeded K-Means button
  document.getElementById('btn-run-kmeans')!.addEventListener('click', () => {
    if (wbState.mode !== 'grid' || wbState.rows.length === 0) return;
    wbState.kmeansClusters = seededKMeans(
      wbState.rows.map((r) => r.features),
      4,
      42,
    );
    renderWorkbenchResults(document.getElementById('wb-audit-box')!.innerHTML);
    (document.getElementById('sel-preview-band') as HTMLSelectElement).value = 'kmeans';
    drawWorkbenchPreview();
  });

  // Auto-Download & Process Region Locally
  document.getElementById('btn-auto-stream')!.addEventListener('click', async () => {
    const cfg = getCurrentCredentialConfig();
    const policy = resolveSharingPolicy(cfg);
    if (!policy.allowedToRun) {
      statusEl.textContent = policy.blockReason ?? 'Please confirm credential policy first.';
      return;
    }

    const regionName = (document.getElementById('reg-name') as HTMLInputElement).value.trim() || 'Custom Region';
    const bbox: [number, number, number, number] = [
      Number((document.getElementById('reg-min-lon') as HTMLInputElement).value),
      Number((document.getElementById('reg-min-lat') as HTMLInputElement).value),
      Number((document.getElementById('reg-max-lon') as HTMLInputElement).value),
      Number((document.getElementById('reg-max-lat') as HTMLInputElement).value),
    ];

    statusEl.textContent = `Streaming public tiles for "${regionName}" directly into your browser...`;
    const res = await streamAndProcessRegionLocally({
      regionName,
      bbox,
      credConfig: cfg,
      apiBaseUrl: getApiBase(),
      gridSize: 24,
    });

    const [minLon, minLat, maxLon, maxLat] = bbox;
    const rows: WorkbenchState['rows'] = [];
    for (let r = 0; r < res.gridHeight; r++) {
      for (let c = 0; c < res.gridWidth; c++) {
        const idx = r * res.gridWidth + c;
        rows.push({
          id: `px_${r}_${c}`,
          lon: minLon + ((c + 0.5) / res.gridWidth) * (maxLon - minLon),
          lat: maxLat - ((r + 0.5) / res.gridHeight) * (maxLat - minLat),
          features: res.pixelFeatures[idx],
        });
      }
    }

    wbState = {
      mode: 'grid',
      title: `Auto-Streamed Region: ${regionName} (${res.utmEpsg}, 10 m snapped)`,
      width: res.gridWidth,
      height: res.gridHeight,
      bbox,
      bands: res.bands,
      bandNames: res.channelNames,
      featureDim: res.channelNames.length,
      rows,
      metricSummary: res.boundsAudit.directAdditivePass
        ? `Bounds PASS (max ICC ${res.boundsAudit.maxIcc.toFixed(3)})`
        : `Audit Flagged (${res.boundsAudit.flaggedChannels.length} ch ICC >= 0.50)`,
      taskKind: 'features-only',
      manifest: res.manifest,
    };

    let shareNote = 'Private local-only run (0 bytes shared).';
    if (policy.willShareProcessedResults) {
      const contribPayload = {
        region_name: regionName,
        bbox,
        credential_mode:
          cfg.mode === 'shared_nasa_test'
            ? 'shared_nasa_test'
            : cfg.mode === 'byok'
              ? 'byok_opt_in'
              : 'zero_account_opt_in',
        plugins_used: res.streamsSucceeded,
        manifest: res.manifest,
        bounds_audit: {
          utmSnapped10m: res.boundsAudit.utmSnapped10m,
          finite100Pct: res.boundsAudit.finite100Pct,
          meanIcc: res.boundsAudit.meanIcc,
          maxIcc: res.boundsAudit.maxIcc,
          recommendedMode: res.boundsAudit.recommendedMode,
        },
        metrics: { n_pixels: rows.length, feature_dim: res.channelNames.length },
        contributor_label: (document.getElementById('reg-contrib') as HTMLInputElement).value.trim() || 'Community User',
      };
      // Hard client-side guard ensuring zero credential fields can ever enter payload
      assertNoCredentialsInPayload(contribPayload);
      try {
        const postRes = await fetch(`${getApiBase()}/api/v1/contributions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(contribPayload),
        });
        if (postRes.ok) {
          shareNote = 'Processed summary & .geoplugin.json manifest integrated into platform D1 & GitHub queue.';
        } else {
          throw new Error(`HTTP ${postRes.status}`);
        }
      } catch {
        const cur = JSON.parse(localStorage.getItem('geoplugin_local_contributions') || '[]');
        cur.unshift({
          created_at: new Date().toISOString(),
          region_name: regionName,
          utm_crs: res.utmEpsg,
          credential_mode: contribPayload.credential_mode,
          contributor_label: contribPayload.contributor_label,
        });
        localStorage.setItem('geoplugin_local_contributions', JSON.stringify(cur.slice(0, 20)));
        shareNote = 'Saved processed .geoplugin.json summary to local preview catalog (will sync live once Worker API is deployed).';
      }
      refreshCommunityCatalog();
    }

    statusEl.textContent = `${policy.policySummary} ${shareNote}`;
    renderWorkbenchResults(
      `<strong>10 m UTM Snap &amp; Provisional Design Bounds:</strong> ${res.manifest.crs} origin (${res.manifest.origin_x_m}, ${res.manifest.origin_y_m}) · Finite 100%: ${res.boundsAudit.finite100Pct} · Mean/Max ICC: ${res.boundsAudit.meanIcc.toFixed(3)} / ${res.boundsAudit.maxIcc.toFixed(3)}<br/>` +
        `<strong>Live Stream Log:</strong><br/>${res.streamLogs.map((l) => `• ${l}`).join('<br/>')}`,
    );
  });

  // Real Verified 6-Landscape Benchmark + ChannelICCProjector + ForwardWeightCompiler (.safetensors)
  document.getElementById('btn-run-real-6site')!.addEventListener('click', () => {
    if (!verifiedSample) {
      statusEl.textContent = 'Verified 6-landscape sample is still loading; please click again in a moment.';
      return;
    }
    const pxs = verifiedSample.pixels;
    const zHost = pxs.map((p) => p.emb_monsoon_64d.slice(0, 16));
    const sRaw = pxs.map((p) => p.plugin_za32.slice(10, 32)); // ZeroAccount_AllWeather_22D
    const sites = pxs.map((p) => p.site_id);
    const unif = pxs.map((p) => p.ssl_uniform);
    const labels = pxs.map((p) => p.worldcover_label);

    const iccRes = applyChannelIccProjector(sRaw, sites, unif, 0.50);
    const compiled = compileForwardWeights(zHost, iccRes.projected, labels, sites, [0.0, 0.35, 0.65, 1.0, 1.45]);

    const manifest = {
      spec_version: '0.1.0',
      plugin_id: 'ZeroAccount_AllWeather_22D_ICC_Projected',
      version: '0.3.0',
      license: 'AGPL-3.0-or-later',
      author: 'Amit Kumar <k.a.m.i.t@protonmail.com>',
      spatial_class: 'class_1_fine_surface' as const,
      scale_type: 'metric_preserving' as const,
      native_support_radius_m: 50,
      crs: 'EPSG:32645',
      pixel_size_m: 10,
      origin_x_m: 374800,
      origin_y_m: 2255600,
      width_px: 1000,
      height_px: 1000,
      temporal_mode: 'monsoon_2026_all_weather' as const,
      time_window_utc: ['2026-06-01T00:00:00Z', '2026-10-15T23:59:59Z'] as [string, string],
      channel_names: verifiedSample.plugin_za32_channel_names.slice(10, 32),
      validity_channel_indices: [15, 21],
    };

    wbState = {
      mode: 'points',
      title: 'Real 6-Landscape 0-S2 Monsoon Benchmark: TESSERA Alone vs + ForwardWeightCompiler (.safetensors)',
      width: 0,
      height: 0,
      bbox: [69.6, 16.7, 91.8, 31.4],
      bands: [],
      bandNames: verifiedSample.plugin_za32_channel_names.slice(10, 32),
      featureDim: 16 + 22,
      rows: pxs.map((p, i) => ({
        id: p.pixel_id,
        lon: p.lon,
        lat: p.lat,
        features: iccRes.projected[i],
        observed: p.worldcover_label,
        predicted: compiled.predict(zHost[i], iccRes.projected[i]),
      })),
      metricSummary: `Host ${compiled.hostOnlyMacroF1.toFixed(3)} -> Compiled ${compiled.compiledMacroF1.toFixed(3)} (tau=${compiled.selectedTau})`,
      taskKind: 'classification',
      manifest,
      compiledWeights: compiled,
    };
    statusEl.textContent = `Compiled real convex dual-block readout weights (${(compiled.safetensorsBytes / 1024).toFixed(1)} KB .safetensors) across 360 real pixels from 6 Indian landscapes in browser memory.`;
    renderWorkbenchResults(
      `<strong>ChannelICCProjector &amp; ForwardWeightCompiler Live Browser Audit:</strong><br/>` +
        `• Projected ${iccRes.flaggedIndices.length}/22 channels with uniform-pixel site ICC &ge; 0.50 (mean ICC ${iccRes.meanIcc.toFixed(3)}, max ${iccRes.maxIcc.toFixed(3)}).<br/>` +
        `• Spatially-grouped CV across 6 disjoint Indian landscapes: ${compiled.cvByTau.map((c) => `tau=${c.tau}: F1=${c.macroF1.toFixed(3)}`).join(' · ')}.<br/>` +
        `• Click <strong>Download Compiled Weights (.safetensors)</strong> above to inspect the portable raw-feature matrix!`,
    );
  });

  // Real 164-Overpass USCRN 2026 Soil Moisture Benchmark
  document.getElementById('btn-run-real-uscrn')!.addEventListener('click', () => {
    if (!verifiedSample || verifiedSample.uscrn_overpasses.length === 0) {
      const demo = getSoilMoistureDemo();
      const X = demo.stations.map((s) => s.features12);
      const y = demo.stations.map((s) => s.observedVwc);
      const m = fitRidgeProbe(X, y, 1.0);
      wbState = {
        mode: 'points',
        title: demo.title,
        width: 0,
        height: 0,
        bbox: [69, 17, 92, 31],
        bands: [],
        bandNames: NISAR_STATS_12D_CHANNELS.map((c) => c.code),
        featureDim: 12,
        rows: demo.stations.map((s, i) => ({
          id: s.id,
          lon: s.lon,
          lat: s.lat,
          features: s.features12,
          observed: s.observedVwc,
          predicted: Number(m.cvPredictions[i].toFixed(4)),
        })),
        metricSummary: `CV RMSE ${m.cvRmse.toFixed(4)} · R² ${m.cvR2.toFixed(3)}`,
        taskKind: 'regression',
      };
      renderWorkbenchResults('Fitted local Ridge probe on 24 soil-moisture passes.');
      return;
    }

    const ovs = verifiedSample.uscrn_overpasses;
    const xBase = ovs.map((r) => [...r.emb_2bl_32d.slice(0, 12), ...r.gcov_overpass_9d]);
    const xFused = ovs.map((r) => [
      ...r.emb_2bl_32d.slice(0, 12),
      ...r.gcov_overpass_9d,
      ...r.nisar_stats_12d,
      ...r.terrain_morph_8d,
      ...r.met_causal_8d,
    ]);
    const y = ovs.map((r) => r.vwc_5cm_m3m3);
    const mBase = fitRidgeProbe(xBase, y, 10.0);
    const mFused = fitRidgeProbe(xFused, y, 10.0);

    wbState = {
      mode: 'points',
      title: `Real 2026 NOAA USCRN 5 cm Topsoil Moisture (12 Stations, n = ${ovs.length} Overpasses)`,
      width: 0,
      height: 0,
      bbox: [-120, 28, -80, 44],
      bands: [],
      bandNames: NISAR_STATS_12D_CHANNELS.map((c) => c.code),
      featureDim: xFused[0].length,
      rows: ovs.map((r, i) => ({
        id: `${r.station_id}#${r.overpass_idx}`,
        lon: r.lon,
        lat: r.lat,
        features: r.nisar_stats_12d,
        observed: r.vwc_5cm_m3m3,
        predicted: Number(mFused.cvPredictions[i].toFixed(4)),
      })),
      metricSummary: `Base ${mBase.cvRmse.toFixed(4)} -> +GeoPlugin ${mFused.cvRmse.toFixed(4)} m³/m³ (R² ${mFused.cvR2.toFixed(3)})`,
      taskKind: 'regression',
    };
    statusEl.textContent = `Evaluated real 164 USCRN 5 cm soil-moisture overpasses in browser memory: RMSE dropped from ${mBase.cvRmse.toFixed(4)} to ${mFused.cvRmse.toFixed(4)} m³/m³.`;
    renderWorkbenchResults(
      `<strong>Real 12-Station NOAA USCRN 2026 Evaluation (5-Fold Browser Ridge):</strong><br/>` +
        `• Frozen TESSERA + Overpass GCOV: RMSE = <strong>${mBase.cvRmse.toFixed(4)} m³/m³</strong> (R² = ${mBase.cvR2.toFixed(3)})<br/>` +
        `• + NISAR_Stats_12D + Terrain_Morph_8D + Met_Causal_8D: RMSE = <strong>${mFused.cvRmse.toFixed(4)} m³/m³</strong> (R² = ${mFused.cvR2.toFixed(3)}).<br/>` +
        `• Official retrospective LOSO paper verification: site-mean RMSE <code>0.1249 -> 0.0893 m³/m³</code> (<code>0.0941</code> without <code>GWETTOP</code>, <code>P2.4 p_holm = 0.00293</code>; pooled <code>0.1340 -> 0.0974</code>; matched <code>L3_SME2</code> <code>bit0 n=70</code> pooled <code>0.0870</code> vs <code>0.1175</code>).`,
    );
  });

  // 1-click 24x24 Village Grid Demo
  document.getElementById('btn-demo-village')!.addEventListener('click', () => {
    const alpha = Number((document.getElementById('sel-alpha') as HTMLSelectElement).value) || 1.0;
    const demo = getVillageMonsoonGridDemo();
    const trX = demo.trainIndices.map((idx) => Array.from(demo.stats12Flat.slice(idx * 12, (idx + 1) * 12)));
    const trY = demo.trainIndices.map((idx) => demo.trueLabels[idx]);
    const model = fitLogisticProbe(trX, trY, alpha, 220);

    const predictedGrid: string[] = [];
    const rows: WorkbenchState['rows'] = [];
    const [minLon, minLat, maxLon, maxLat] = demo.bbox;
    for (let r = 0; r < demo.height; r++) {
      for (let c = 0; c < demo.width; c++) {
        const idx = r * demo.width + c;
        const feat = Array.from(demo.stats12Flat.slice(idx * 12, (idx + 1) * 12));
        const pred = model.predict(feat).label;
        predictedGrid.push(pred);
        rows.push({
          id: `px_${r}_${c}`,
          lon: minLon + ((c + 0.5) / demo.width) * (maxLon - minLon),
          lat: maxLat - ((r + 0.5) / demo.height) * (maxLat - minLat),
          features: feat,
          observed: demo.trueLabels[idx],
          predicted: pred,
        });
      }
    }
    const palette: Record<string, string> = {};
    model.classes.forEach((cls, i) => { palette[cls] = CLASS_COLORS[i % CLASS_COLORS.length]; });

    wbState = {
      mode: 'grid',
      title: demo.title,
      width: demo.width,
      height: demo.height,
      bbox: demo.bbox,
      bands: demo.bands,
      bandNames: NISAR_STATS_12D_CHANNELS.map((c) => c.code),
      featureDim: 12,
      rows,
      metricSummary: `Macro-F1 ${model.cvMacroF1.toFixed(3)} · Acc ${(model.cvAccuracy * 100).toFixed(1)}%`,
      taskKind: 'classification',
      classPalette: palette,
      predictedLabelsGrid: predictedGrid,
    };
    statusEl.textContent = 'Computed exact NISAR_Stats_12D over 576 pixels x 6 monsoon passes locally. Double-click any pixel on the map to run cosine similarity search, or download Float32 GeoTIFF for QGIS.';
    renderWorkbenchResults('Exact client-side <code>NISAR_Stats_12D</code> computation matching Python within <code>1e-6</code>. Double-click any pixel on the preview map for instant similarity search!');
  });

  // Custom Local File Pipeline
  document.getElementById('btn-run-upload')!.addEventListener('click', async () => {
    try {
      const fNisar = (document.getElementById('file-nisar') as HTMLInputElement).files?.[0];
      const fTessGrid = (document.getElementById('file-tessera-grid') as HTMLInputElement).files?.[0];
      const fTessScale = (document.getElementById('file-tessera-scales') as HTMLInputElement).files?.[0];
      const fLabels = (document.getElementById('file-labels') as HTMLInputElement).files?.[0];
      const alpha = Number((document.getElementById('sel-alpha') as HTMLSelectElement).value) || 1.0;
      if (!fNisar) {
        statusEl.textContent = 'Select a multi-pass NISAR CSV or GeoTIFF first, or click Auto-Download Region above.';
        return;
      }

      let mode: 'grid' | 'points' = 'points';
      let width = 0, height = 0;
      let bbox: [number, number, number, number] = [0, 0, 1, 1];
      let bands: Float32Array[] = [];
      let rows: WorkbenchState['rows'] = [];

      if (fNisar.name.toLowerCase().endsWith('.tif') || fNisar.name.toLowerCase().endsWith('.tiff')) {
        const tif = await readGeoTiffBuffer(await fNisar.arrayBuffer());
        mode = 'grid';
        width = tif.width;
        height = tif.height;
        bbox = tif.bbox;
        bands = tif.bands;
        const [minLon, minLat, maxLon, maxLat] = bbox;
        for (let r = 0; r < height; r++) {
          for (let c = 0; c < width; c++) {
            const idx = r * width + c;
            rows.push({
              id: `px_${r}_${c}`,
              lon: minLon + ((c + 0.5) / width) * (maxLon - minLon),
              lat: maxLat - ((r + 0.5) / height) * (maxLat - minLat),
              features: bands.map((b) => b[idx]),
            });
          }
        }
      } else {
        const csv = parseCsvText(await fNisar.text());
        const passObs: RawPassObservation[] = csv.rows.map((r, i) => ({
          pixelId: r.pixel_id || r.station_id || r.id || `row_${i + 1}`,
          lon: r.lon ? Number(r.lon) : 0,
          lat: r.lat ? Number(r.lat) : 0,
          hhhhDb: Number(r.hhhh_db ?? r.co_db ?? -12.0),
          hvhvDb: Number(r.hvhv_db ?? r.cross_db ?? -19.0),
          rtcN: r.rtc_n ? Number(r.rtc_n) : 0,
          splitDb: r.split_db ? Number(r.split_db) : 0,
          coherence: r.coherence ? Number(r.coherence) : undefined,
        }));
        const summaries = computeStats12FromPassRecords(passObs);
        rows = summaries.map((s) => ({
          id: s.pixelId,
          lon: s.lon ?? 0,
          lat: s.lat ?? 0,
          features: Array.from(s.features),
        }));
      }

      let fullFeatures = rows.map((r) => [...r.features]);
      if (fTessGrid && fTessScale) {
        const tess = dequantizeGeoTesseraNpy(await fTessGrid.arrayBuffer(), await fTessScale.arrayBuffer());
        if (tess.numPixels !== rows.length) throw new Error('GeoTessera pixel count mismatch.');
        fullFeatures = rows.map((r, idx) => {
          const base = idx * tess.dims;
          const tv: number[] = [];
          for (let d = 0; d < tess.dims; d++) tv.push(tess.embeddings[base + d]);
          return [...tv, ...r.features];
        });
      }

      let metricSummary = 'Features computed locally';
      let taskKind: WorkbenchState['taskKind'] = 'features-only';
      let classPalette: Record<string, string> | undefined;
      let predictedLabelsGrid: string[] | undefined;

      if (fLabels) {
        const labelCsv = parseCsvText(await fLabels.text());
        const targetMap = new Map<string, string>();
        for (const r of labelCsv.rows) {
          const id = r.pixel_id || r.station_id || r.id;
          const tgt = r.target ?? r.label ?? r.value ?? r.vwc;
          if (id && tgt) targetMap.set(id, tgt);
        }
        const labeledIdx: number[] = [];
        const rawTgts: string[] = [];
        rows.forEach((r, idx) => {
          const t = targetMap.get(r.id);
          if (t !== undefined) { labeledIdx.push(idx); rawTgts.push(t); }
        });
        if (labeledIdx.length >= 4) {
          const trX = labeledIdx.map((i) => fullFeatures[i]);
          if (rawTgts.every((t) => Number.isFinite(Number(t)))) {
            const m = fitRidgeProbe(trX, rawTgts.map(Number), alpha);
            taskKind = 'regression';
            metricSummary = `CV RMSE ${m.cvRmse.toFixed(4)} · R² ${m.cvR2.toFixed(3)}`;
            rows.forEach((r, idx) => {
              if (targetMap.has(r.id)) r.observed = Number(targetMap.get(r.id)!);
              r.predicted = Number(m.predict(fullFeatures[idx]).toFixed(4));
            });
          } else {
            const m = fitLogisticProbe(trX, rawTgts, alpha);
            taskKind = 'classification';
            metricSummary = `CV Macro-F1 ${m.cvMacroF1.toFixed(3)} · Acc ${(m.cvAccuracy * 100).toFixed(1)}%`;
            classPalette = {};
            m.classes.forEach((c, i) => { classPalette![c] = CLASS_COLORS[i % CLASS_COLORS.length]; });
            predictedLabelsGrid = rows.map((r, idx) => {
              if (targetMap.has(r.id)) r.observed = targetMap.get(r.id)!;
              const p = m.predict(fullFeatures[idx]).label;
              r.predicted = p;
              return p;
            });
          }
        }
      }

      wbState = {
        mode,
        title: `Local File Run: ${fNisar.name}`,
        width,
        height,
        bbox,
        bands,
        bandNames: NISAR_STATS_12D_CHANNELS.map((c) => c.code),
        featureDim: fullFeatures[0]?.length ?? 12,
        rows,
        metricSummary,
        taskKind,
        classPalette,
        predictedLabelsGrid,
      };
      statusEl.textContent = `Finished locally: ${rows.length} rows processed completely offline.`;
      renderWorkbenchResults('Local file run completed with zero network upload.');
    } catch (err) {
      statusEl.textContent = `Input error: ${err instanceof Error ? err.message : String(err)}`;
    }
  });

  // Downloads
  document.getElementById('btn-dl-tif')!.addEventListener('click', () => {
    if (wbState.mode !== 'grid' || wbState.bands.length === 0) return;
    const buf = writeFloat32GeoTiff({ width: wbState.width, height: wbState.height, bands: wbState.bands, bbox: wbState.bbox });
    triggerDownload(new Blob([buf], { type: 'image/tiff' }), 'geoplugin_10m_qgis.tif');
  });
  document.getElementById('btn-dl-manifest')!.addEventListener('click', () => {
    if (!wbState.manifest) return;
    triggerDownload(new Blob([JSON.stringify(wbState.manifest, null, 2)], { type: 'application/json' }), `${wbState.manifest.plugin_id}.geoplugin.json`);
  });
  document.getElementById('btn-dl-safetensors')!.addEventListener('click', () => {
    if (!wbState.compiledWeights) return;
    triggerDownload(new Blob([wbState.compiledWeights.safetensorsBuffer], { type: 'application/octet-stream' }), 'geoplugin_forward_weights.safetensors');
  });
  document.getElementById('btn-dl-csv')!.addEventListener('click', () => {
    if (wbState.rows.length === 0) return;
    const headers = ['pixel_id', 'lon', 'lat', ...wbState.bandNames.slice(0, wbState.rows[0].features.length), 'observed', 'predicted'];
    const dataRows = wbState.rows.map((r) => [r.id, r.lon.toFixed(6), r.lat.toFixed(6), ...r.features.map((v) => Number(v.toFixed(5))), r.observed ?? '', r.predicted ?? '']);
    triggerDownload(new Blob([buildCsvString(headers, dataRows)], { type: 'text/csv;charset=utf-8' }), 'geoplugin_output.csv');
  });
  document.getElementById('btn-dl-geojson')!.addEventListener('click', () => {
    if (wbState.rows.length === 0) return;
    const gj = buildGeoJsonPoints(
      wbState.rows.map((r) => ({
        lon: r.lon,
        lat: r.lat,
        properties: { pixel_id: r.id, f0: Number((r.features[0] ?? 0).toFixed(4)), observed: r.observed ?? '', predicted: r.predicted ?? '' },
      })),
    );
    triggerDownload(new Blob([gj], { type: 'application/geo+json' }), 'geoplugin_points.geojson');
  });

  document.getElementById('btn-refresh-catalog')!.addEventListener('click', () => refreshCommunityCatalog());
  refreshCommunityCatalog();
}

function mountOrUpdateMarimo(forceReload = false): void {
  const src = buildMarimoIframeSrc(routeState);
  const fullLnk = document.getElementById('lnk-marimo-fullscreen') as HTMLAnchorElement | null;
  if (fullLnk) fullLnk.href = src;

  const toggleBtn = document.getElementById('btn-toggle-marimo-code') as HTMLButtonElement | null;
  if (toggleBtn) {
    toggleBtn.textContent = routeState.showCode
      ? 'Hide Python Code (App View)'
      : 'Show & Edit Python Code';
  }

  const activeScenario = routeState.scenario ?? 'monsoon_0s2';
  const matchedScen = MARIMO_SCENARIO_LABELS.find((s) => s.id === activeScenario);
  const activeLesson = routeState.lesson ?? matchedScen?.lesson ?? '1';

  document.querySelectorAll<HTMLButtonElement>('.marimo-lesson-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.lesson === activeLesson);
  });
  document.querySelectorAll<HTMLButtonElement>('.marimo-scenario-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.scenario === activeScenario);
  });

  if (!forceReload && marimoCurrentUrl === src) return;
  marimoCurrentUrl = src;
  const mount = document.getElementById('marimo-mount')!;
  mount.innerHTML = `<iframe class="marimo-frame" src="${src}" title="GeoPlugin & TESSERA Interactive Step-by-Step Tutorial & Marimo WASM Lab" loading="lazy"></iframe>`;
}

function initMarimoTab(): void {
  document.querySelectorAll<HTMLButtonElement>('.marimo-lesson-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const ls = btn.dataset.lesson as MarimoLessonId;
      const sc = btn.dataset.scenario as MarimoScenarioId;
      const ch = btn.dataset.channel;
      const cb = (btn.dataset.colorBy as 'label' | 'channel') ?? 'channel';
      routeState = {
        ...routeState,
        tab: 'marimo',
        lesson: ls,
        scenario: sc,
        marimoChannel: ch,
        marimoColorBy: cb,
      };
      syncBrowserHash();
      mountOrUpdateMarimo(true);
    });
  });

  document.querySelectorAll<HTMLButtonElement>('.marimo-scenario-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sc = btn.dataset.scenario as MarimoScenarioId;
      const ch = btn.dataset.channel;
      const ls = (btn.dataset.lesson as MarimoLessonId) ?? '1';
      routeState = {
        ...routeState,
        tab: 'marimo',
        lesson: ls,
        scenario: sc,
        marimoChannel: ch,
        marimoColorBy: sc === 'monsoon_0s2' || sc === 'thermal_icc' || sc === 'uscrn_soil' || sc === 'uscrn_no_gwettop' ? 'channel' : 'label',
      };
      syncBrowserHash();
      mountOrUpdateMarimo(true);
    });
  });

  document.getElementById('btn-toggle-marimo-code')!.addEventListener('click', () => {
    routeState = { ...routeState, tab: 'marimo', showCode: !routeState.showCode };
    syncBrowserHash();
    mountOrUpdateMarimo(true);
  });

  document.getElementById('btn-share-marimo')!.addEventListener('click', (ev) => {
    copyShareUrlWithFeedback(ev.currentTarget as HTMLButtonElement, {
      tab: 'marimo',
      lens: routeState.lens,
      lesson: routeState.lesson,
      scenario: routeState.scenario ?? 'monsoon_0s2',
      mode: routeState.mode,
      iccFilter: routeState.iccFilter,
      marimoColorBy: routeState.marimoColorBy,
      marimoChannel: routeState.marimoChannel,
      showCode: routeState.showCode,
    });
  });

  document.getElementById('btn-copy-marimo-uv')!.addEventListener('click', async (ev) => {
    const cmd = 'uv run marimo edit notebooks/explore_geoplugin_embeddings.py';
    const btn = ev.currentTarget as HTMLButtonElement;
    try { await navigator.clipboard.writeText(cmd); } catch { /* ignore */ }
    const prev = btn.innerHTML;
    btn.textContent = 'Command Copied!';
    setTimeout(() => { btn.innerHTML = prev; }, 1500);
  });
}

async function refreshSignatures(): Promise<void> {
  const countEl = document.getElementById('letter-count')!;
  const wallEl = document.getElementById('signatory-wall')!;
  const localRaw = localStorage.getItem('geoplugin_local_signatures');
  const localSigs: { full_name: string; role_background: string; organization_or_district: string; country: string; comment?: string; display_publicly: boolean }[] = localRaw ? JSON.parse(localRaw) : [];

  let totalCount = 1 + localSigs.length;
  let pubList: { full_name: string; role_background: string; organization_or_district: string; country: string; comment?: string }[] = [
    {
      full_name: 'Amit Kumar',
      role_background: 'Initiator · Social Architect, Data Scientist & Researcher',
      organization_or_district: 'GeoPlugin Open Study',
      country: 'India',
      comment: 'Ready-to-use 10 m seasonal NISAR COGs and open .geoplugin.json manifests can put cloud-piercing radar in every district office overnight.',
    },
    ...localSigs.filter((s) => s.display_publicly),
  ];

  try {
    const res = await fetch(`${getApiBase()}/api/v1/letter/signatures`);
    if (res.ok) {
      const js = (await res.json()) as { total_count: number; public_signatories: typeof pubList };
      totalCount = Math.max(1, js.total_count + 1);
      if (js.public_signatories.length > 0) {
        pubList = [...js.public_signatories, pubList[0]];
      }
    }
  } catch {
    // Graceful offline preview fallback
  }

  countEl.textContent = `${totalCount.toLocaleString()} Signator${totalCount === 1 ? 'y' : 'ies'}`;
  wallEl.innerHTML = pubList
    .map(
      (s) => `
      <div class="signatory-item">
        <strong>${s.full_name}</strong> · ${s.role_background}<br/>
        <span style="color:var(--muted);">${s.organization_or_district || 'Independent'} · ${s.country}</span>
        ${s.comment ? `<div style="margin-top:4px; font-style:italic;">"${s.comment}"</div>` : ''}
      </div>
    `,
    )
    .join('');
}

function initLetterTab(): void {
  const shareUrl = `${CANONICAL_URL}#letter`;
  const shareText =
    'Sign the Open Letter to NASA ASF & ISRO NRSC Bhoonidhi asking for ready-to-use 10 m seasonal NISAR_Stats_12D GeoTIFFs and open .geoplugin.json tile-boundary manifests:';

  (document.getElementById('btn-share-x') as HTMLAnchorElement).href =
    `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
  (document.getElementById('btn-share-li') as HTMLAnchorElement).href =
    `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;
  (document.getElementById('btn-share-wa') as HTMLAnchorElement).href =
    `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
  (document.getElementById('btn-share-mail') as HTMLAnchorElement).href =
    `mailto:?subject=${encodeURIComponent('Open Letter to NASA & ISRO: Ready-to-Use 10 m Seasonal NISAR Tiles')}&body=${encodeURIComponent(`${shareText}\n\n${shareUrl}`)}`;

  document.getElementById('btn-share-copy')!.addEventListener('click', (ev) => {
    copyShareUrlWithFeedback(ev.currentTarget as HTMLButtonElement, { tab: 'letter', section: 'card-letter-text' });
  });
  document.getElementById('btn-print-letter')!.addEventListener('click', () => window.print());
  document.getElementById('btn-dl-letter-md')!.addEventListener('click', () => {
    const txt = (document.getElementById('letter-body') as HTMLElement).innerText;
    triggerDownload(new Blob([txt + '\n'], { type: 'text/markdown;charset=utf-8' }), 'Open_Letter_to_NASA_and_ISRO_GeoPlugin.md');
  });

  const form = document.getElementById('form-letter-sign') as HTMLFormElement;
  const statusEl = document.getElementById('letter-status')!;
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const payload = {
      full_name: (document.getElementById('sig-name') as HTMLInputElement).value.trim(),
      role_background: (document.getElementById('sig-role') as HTMLSelectElement).value,
      organization_or_district: (document.getElementById('sig-org') as HTMLInputElement).value.trim() || 'Independent',
      country: (document.getElementById('sig-country') as HTMLInputElement).value.trim(),
      comment: (document.getElementById('sig-comment') as HTMLTextAreaElement).value.trim(),
      display_publicly: (document.getElementById('sig-public') as HTMLInputElement).checked,
      honeypot: (document.getElementById('sig-hp') as HTMLInputElement).value,
    };
    statusEl.style.display = 'block';
    try {
      const res = await fetch(`${getApiBase()}/api/v1/letter/sign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      statusEl.textContent = 'Thank you! Your signature has been recorded in the Open Letter database.';
    } catch {
      const cur = JSON.parse(localStorage.getItem('geoplugin_local_signatures') || '[]');
      cur.unshift(payload);
      localStorage.setItem('geoplugin_local_signatures', JSON.stringify(cur));
      statusEl.textContent = 'Recorded in local preview mode (syncs directly to Cloudflare D1 once Worker is deployed).';
    }
    form.reset();
    refreshSignatures();
  });

  refreshSignatures();
}

interface StudyTabController {
  applyRoute: (r: ExplorerRouteState) => void;
}

function initStudyTab(navigateToHash: (hash: string) => void): StudyTabController {
  const wrap = document.getElementById('scorecard-wrap')!;
  const btnPlain = document.getElementById('btn-view-plain') as HTMLButtonElement;
  const btnTech = document.getElementById('btn-view-tech') as HTMLButtonElement;
  const btnIcc = document.getElementById('btn-view-icc') as HTMLButtonElement;
  let currentView: 'plain' | 'tech' | 'icc' = 'plain';

  const renderScorecard = (mode: 'plain' | 'tech' | 'icc', sync = true) => {
    currentView = mode;
    btnPlain.classList.toggle('btn-primary', mode === 'plain');
    btnTech.classList.toggle('btn-primary', mode === 'tech');
    btnIcc.classList.toggle('btn-primary', mode === 'icc');
    if (sync) syncBrowserHash({ tab: 'study', view: mode });

    if (mode === 'plain') {
      wrap.innerHTML = `
        <table>
          <thead><tr><th>Real-World Test (120 Sites, 8 Streams)</th><th>Verified Result (Mean Site Score Tested; Pooled Labeled Separately)</th><th>Honest Verdict</th></tr></thead>
          <tbody>
            <tr><td><strong>Monsoon Cloud Blackout (0-S2)</strong><br/>48 Indian test sites (32 expansion-only)</td><td><code>ZeroAccount_AllWeather_22D</code> (6.20 MiB mixed med., n=103) lifted mean site F1 <code>0.1840 &rarr; 0.2687</code> (45/48 sites; pooled <code>0.2754 &rarr; 0.3730</code>; non-ALOS terrain+roads alone +0.0527; Wave-3 reanalysis). Core <code>2026 NISAR</code> stack (zero ALOS) lifted 15/16 sites (<code>0.1553 &rarr; 0.2313</code>).</td><td><span class="pill pill-ok">Confirmed Win (P2.1 &amp; P5.2)</span></td></tr>
            <tr><td><strong>Retrospective 5 cm Topsoil Moisture</strong><br/>12 USCRN stations, 164 passes</td><td>12 zero-training NISAR stats beat a 752,545-param neural encoder on 11/12 stations (site RMSE <code>0.1061</code> vs <code>0.1319 m³/m³</code>, <code>H2.3 p_holm = 0.00391</code>). Retrospective multi-sensor fusion cut site RMSE <code>0.1249 &rarr; 0.0893</code> (<code>0.0941</code> without <code>GWETTOP</code>; pooled <code>0.0870</code> vs NASA <code>200 m SME2</code> <code>0.1175</code> on n=70; past-only <code>Met_Causal_8D</code> alone: <code>0.1012</code>).</td><td><span class="pill pill-ok">Confirmed Win (H2.3 &amp; P2.4)</span></td></tr>
            <tr><td><strong>Lightweight Laptop Model (2B-S)</strong><br/>48 Indian test sites (32 expansion-only)</td><td><code>ICC(ZeroAccount_Fine_32D)</code> lifted <code>2B-S</code> mean site F1 <code>0.3537 &rarr; 0.3798</code> (44/48 sites; 30/32 expansion-only; pooled <code>0.5216 &rarr; 0.6057</code>) in 3.7–13.1 KB self-contained bundles. Unprojected plugins already reach <code>0.3764</code> (87% of gain); incremental ICC (+0.0034, p_raw = 0.11394) remains uncertain.</td><td><span class="pill pill-ok">Confirmed Win (P6.3 p_holm = 0.00006)</span></td></tr>
            <tr><td><strong>Forest Canopy Height (GEDI RH100)</strong><br/>15 Indian test sites (5,224 10 m cells)</td><td><code>GeoPlugin_Fine_38D</code> raised mean within-site Spearman <code>rho</code> <code>0.2153 &rarr; 0.3270</code> across 15/15 sites (descriptive pooled R² <code>0.1268 &rarr; 0.3283</code>, RMSE <code>8.58 &rarr; 7.53 m</code>). Plugin-only matches <code>rho</code> (<code>0.3328</code>), while <code>2B-L</code> lowers RMSE.</td><td><span class="pill pill-ok">Confirmed Win (P2.3 p_holm = 0.00031)</span></td></tr>
            <tr><td><strong>Pan-India Surface Water (JRC 1984–2024)</strong><br/>48 Indian test sites</td><td>Within-tile ICC centring moved 31–34/48 sites positively (<code>p_raw = 0.0104–0.0136</code>), but missed 6-test Holm (<code>p_holm = 0.0522–0.0544</code>).</td><td><span class="pill pill-warn">Not Confirmed</span></td></tr>
            <tr><td><strong>Coarse Weather, FiLM &amp; Stale Crops</strong><br/>Provisional design guardrails</td><td>Uncentred coarse Class II layers hurt site F1 (<code>0.3188 &rarr; 0.1957</code>); 500-iter FiLM failed to converge on 6/6 fits; 2021–22 crop labels on 2026 radar (B=2 sites) degraded transfer (<code>0.1725 &rarr; 0.1461</code>).</td><td><span class="pill pill-no">Honest Negative / Guardrail</span></td></tr>
          </tbody>
        </table>
      `;
      return;
    }

    if (mode === 'icc') {
      const rows = studySummary?.icc_bounds_table ?? [];
      wrap.innerHTML = `
        <table>
          <thead><tr><th>Plugin</th><th>Spatial Class</th><th>Support (m)</th><th>Core 36 Mean / Max ICC</th><th>Pan-India 108 Mean / Max ICC</th><th>Direct Bound (&lt;1000 m, ICC&lt;0.50)</th><th>Recommended Mode</th></tr></thead>
          <tbody>
            ${rows
              .map(
                (r) => `
              <tr>
                <td><code>${r.plugin_id}</code></td>
                <td>${r.spatial_class}</td>
                <td>${r.native_support_radius_m.toLocaleString()}</td>
                <td>${r.core36_mean_icc.toFixed(3)} / ${r.core36_max_icc.toFixed(3)}</td>
                <td>${r.pan108_mean_icc !== null ? `${r.pan108_mean_icc.toFixed(3)} / ${r.pan108_max_icc?.toFixed(3)}` : 'N/A (core)'}</td>
                <td><span class="pill ${r.direct_bound_pass ? 'pill-ok' : 'pill-warn'}">${r.direct_bound_pass ? 'PASS' : 'AUDIT / CAUSAL'}</span></td>
                <td><code>${r.recommended_mode}</code></td>
              </tr>
            `,
              )
              .join('')}
          </tbody>
        </table>
      `;
      return;
    }

    const tests = studySummary?.primary_tests ?? [];
    wrap.innerHTML = `
      <table>
        <thead><tr><th>Fam</th><th>Locked Primary Test ID</th><th>Metric</th><th>Sites (B)</th><th>Mean Site (Base &rarr; Cand)</th><th>Site Delta [95% CI]</th><th>Pooled (Base &rarr; Cand)</th><th>Better</th><th>p_raw / p_holm</th><th>Outcome</th></tr></thead>
        <tbody>
          ${tests
            .map((t) => {
              const cls = t.outcome === 'WIN_HOLM' ? 'pill-ok' : t.outcome === 'LOSS_HOLM' ? 'pill-no' : 'pill-warn';
              const siteStr = t.site_base != null && t.site_cand != null ? `${t.site_base.toFixed(4)} &rarr; ${t.site_cand.toFixed(4)}` : 'Paired';
              const poolStr = t.pooled_base !== null && t.pooled_cand !== null ? `${t.pooled_base.toFixed(4)} &rarr; ${t.pooled_cand.toFixed(4)}${t.sign_reversal ? ' [rev]' : ''}` : 'N/A';
              return `
              <tr>
                <td><code>${t.family}</code></td>
                <td><code>${t.test_id}</code></td>
                <td>${t.metric}</td>
                <td>${t.n_blocks}</td>
                <td>${siteStr}</td>
                <td>${t.delta >= 0 ? '+' : ''}${t.delta.toFixed(4)} [${t.ci95[0].toFixed(4)}, ${t.ci95[1].toFixed(4)}]</td>
                <td>${poolStr}</td>
                <td>${t.sites_better}/${t.n_blocks}</td>
                <td>${t.p_raw.toFixed(5)} / <strong>${t.p_holm.toFixed(5)}</strong></td>
                <td><span class="pill ${cls}">${t.outcome}</span></td>
              </tr>
            `;
            })
            .join('')}
        </tbody>
      </table>
    `;
  };

  btnPlain.addEventListener('click', () => renderScorecard('plain', true));
  btnTech.addEventListener('click', () => renderScorecard('tech', true));
  btnIcc.addEventListener('click', () => renderScorecard('icc', true));
  renderScorecard('plain', false);

  document.getElementById('btn-share-scorecard')!.addEventListener('click', (ev) => {
    copyShareUrlWithFeedback(ev.currentTarget as HTMLButtonElement, {
      tab: 'study',
      section: 'card-scorecard',
      view: currentView,
    });
  });

  // Task Suitability Advisor
  const selUse = document.getElementById('sel-usecase') as HTMLSelectElement;
  const advOut = document.getElementById('advisory-output')!;
  const advisories: Record<string, { cls: string; badge: string; body: string }> = {
    soil: { cls: 'go', badge: 'CONFIRMED RETROSPECTIVE WIN (H2.3 & P2.4)', body: 'In our retrospective USCRN 5 cm benchmark (annual 2026 host/radar context + pre-overpass MERRA-2), zero-training NISAR_Stats_12D beats the 752,545-param neural encoder (0.1061 vs 0.1319 m³/m³ site RMSE, 11/12, H2.3 p_holm = 0.00391). Multi-sensor fusion lowers site RMSE from 0.1249 to 0.0893 m³/m³ (11/12, P2.4 p_holm = 0.00293; 0.0941 without modeled GWETTOP; pooled 0.0870 vs NASA 200 m L3_SME2 0.1175 on n = 70 frames). Note past-only Met_Causal_8D alone reaches 0.1012 site RMSE (p_raw = 0.44482 vs full stack).' },
    monsoon: { cls: 'go', badge: 'CONFIRMED WIN ACROSS 48 INDIAN LANDSCAPES (P2.1 & P5.2)', body: 'Under controlled 0-S2 monsoon optical removal, ZeroAccount_AllWeather_22D (6.20 MiB mixed median across n = 103 tiles, zero keys) lifted mean site Macro-F1 from 0.1840 to 0.2687 across 45 of 48 test sites (pooled 0.2754 -> 0.3730, p_holm = 0.00006; 30/32 expansion-only sites; non-ALOS terrain+roads alone add +0.0527). On core 16 sites with 2026 NISAR (zero ALOS), P2.1 lifted 15/16 sites (0.1553 -> 0.2313, p_holm = 0.00037).' },
    wc2bs: { cls: 'go', badge: 'CONFIRMED WIN FOR LIGHTWEIGHT 2B-S MODEL (P4.1 & P6.3)', body: 'Attaching ICC-projected ZeroAccount_Fine_32D lifted 2B-S mean site Macro-F1 from 0.3537 to 0.3798 across 44 of 48 test sites (pooled 0.5216 -> 0.6057, P6.3 p_holm = 0.00006; 30/32 expansion-only) in 3.7–13.1 KB self-contained .safetensors bundles. Matched unprojected plugins already reach 0.3764 (+0.0227, 87% of the gain), while the incremental effect of within-tile ICC centring (+0.0034, p_raw = 0.11394) remains uncertain.' },
    canopy: { cls: 'go', badge: 'CONFIRMED WIN ON 15/15 FOREST SITES (P2.3)', body: 'Across 15 evaluable Indian test sites (5,224 10 m cell observations derived from GEDI L4A V3 footprints), GeoPlugin_Fine_38D raised mean within-site RH100 Spearman rho from 0.2153 to 0.3270 (15/15 sites, p_holm = 0.00031; descriptive pooled R² 0.1268 -> 0.3283, RMSE 8.58 -> 7.53 m). Plugin-only matches within-site rho (0.3328), while 2B-L lowers pooled RMSE.' },
    jrc: { cls: 'caution', badge: 'NOT CONFIRMED AFTER ICC PROJECTION (JRC 1984–2024)', body: 'Unprojected Landsat regional Kelvin channels (max ICC = 0.828 across 108 sites; 0.836 on 48 train sites) degraded JRC surface-water transfer. Within-tile ICC centring moved 31–34 of 48 sites positively (p_raw = 0.01044–0.01360), yet missed 6-test Holm (p_holm = 0.05220–0.05440) and is not confirmed.' },
    coarse: { cls: 'stop', badge: 'PROVISIONAL GUARDRAIL — AUDIT SITE ICC BEFORE ATTACHMENT', body: 'Uncentred coarse Class II layers (Met_Annual_10D, TROPOMI_NO2_6D, Elev_ASL_1D, ICC >= 0.78) lowered core WorldCover mean site F1 from 0.3188 to 0.1957 (pooled 0.4985 -> 0.4321). Site centring recovered 0.3079 (+0.1122, P3.1 p_holm = 0.01016, still below 2B-L alone).' },
    old_crop: { cls: 'stop', badge: 'NOT RECOMMENDED — STALE LABELS ON 2 TEST SITES', body: 'Pairing 2026 radar with 2021–2022 AgriFieldNet crop labels on B = 2 test sites degraded pooled transfer (0.1725 -> 0.1461 / 0.0314). Two test sites cannot isolate crop rotation from label age, alignment error, or regional shift; evaluate with same-season labels.' },
  };
  const renderAdv = (sync = false) => {
    const it = advisories[selUse.value] ?? advisories.soil;
    advOut.className = `advisory-box ${it.cls}`;
    advOut.innerHTML = `<strong>${it.badge}</strong><p style="margin:6px 0 0;">${it.body}</p>`;
    if (sync) syncBrowserHash({ tab: 'study', usecase: selUse.value as ExplorerRouteState['usecase'] });
  };
  selUse.addEventListener('change', () => renderAdv(true));
  renderAdv(false);

  document.getElementById('btn-share-advisor')!.addEventListener('click', (ev) => {
    copyShareUrlWithFeedback(ev.currentTarget as HTMLButtonElement, {
      tab: 'study',
      section: 'card-advisor',
      usecase: selUse.value as ExplorerRouteState['usecase'],
    });
  });

  // Planner
  const inKm = document.getElementById('in-plan-km') as HTMLInputElement;
  const selStack = document.getElementById('sel-plan-stack') as HTMLSelectElement;
  const updatePlanner = (sync = false) => {
    const km = Math.max(1, Number(inKm.value) || 11);
    const blocks = (km * km) / 121.0;
    const cfg =
      selStack.value === 'za_aw22'
        ? { dl: 6.20, cpu: 6.5, phone: 6.0, flag: 'ZeroAccount_AllWeather_22D' }
        : selStack.value === 'za_fine32'
          ? { dl: 19.68, cpu: 43.9, phone: 14.0, flag: 'ZeroAccount_Fine_32D' }
          : { dl: 845.2, cpu: 465.0, phone: 20.0, flag: 'GeoPlugin_Fine_38D' };
    const dl = blocks * cfg.dl;
    const cpuMin = (blocks * cfg.cpu) / 60;
    const phone = blocks * cfg.phone;
    document.getElementById('planner-stats')!.innerHTML = `
      <div class="stat-tile"><div class="stat-label">Plugin Volume (Mixed Raster+HTTP)</div><div class="stat-value">${dl >= 1024 ? `${(dl / 1024).toFixed(2)} GiB` : `${dl.toFixed(1)} MiB`}</div><div class="stat-note">${(km * km).toLocaleString()} km² · excludes host TESSERA download</div></div>
      <div class="stat-tile"><div class="stat-label">Plugin CPU &amp; Stored Tile</div><div class="stat-value">${cpuMin < 1 ? `${Math.round(cpuMin * 60)} s` : `${cpuMin.toFixed(1)} min`} / ${phone.toFixed(1)} MB</div><div class="stat-note">Zero GPU · &lt;1 ms linear readout</div></div>
    `;
    document.getElementById('cli-preview')!.textContent = (
      selStack.value === 'nisar_fine38'
        ? [
            `# Generate 12-band NISAR_Stats_12D COG + .geoplugin.json with nisar-tessera-sdk:`,
            `nisar-tessera stats12 --shard-npz ./tile.npz --reference-tiff ./utm10m.tif --out-tif ./NISAR_Stats_12D.tif --emit-geoplugin-manifest ./NISAR_Stats_12D.geoplugin.json`,
            `geoplugin check-bounds --manifest ./NISAR_Stats_12D.geoplugin.json`,
            `# Zero-credential 48-site offline replay shards: https://doi.org/${ZENODO_DOI}`,
          ]
        : [
            `# Audit manifest bounds & launch local Marimo WASM explorer with uv:`,
            `uv run python -m geoplugin.cli check-bounds --manifest ./${cfg.flag}.geoplugin.json`,
            `uv run marimo edit notebooks/explore_geoplugin_embeddings.py`,
          ]
    ).join('\n');
    if (sync) syncBrowserHash({ tab: 'study', km, stack: selStack.value as ExplorerRouteState['stack'] });
  };
  [inKm, selStack].forEach((e) => e.addEventListener('input', () => updatePlanner(true)));
  updatePlanner(false);

  document.getElementById('btn-share-planner')!.addEventListener('click', (ev) => {
    copyShareUrlWithFeedback(ev.currentTarget as HTMLButtonElement, {
      tab: 'study',
      section: 'card-planner',
      km: Math.max(1, Number(inKm.value) || 11),
      stack: selStack.value as ExplorerRouteState['stack'],
    });
  });

  // Shareable Deep Links Directory
  const deepLinks = [
    { label: 'Interactive Step-by-Step Tutorial (Start)', hash: '#tutorial', desc: '6-step guided public-science tutorial with live experiments & auto-running WASM' },
    { label: 'Lesson 3: Regional Shortcut Trap (Site ICC)', hash: '#lesson-3', desc: 'Contrast regional Kelvin heat (ICC 0.836) vs 210 m local cooling live' },
    { label: 'Lesson 4: 12 Stats Beat 752k Neural Net', hash: '#lesson-4', desc: 'Explore 164 real USCRN 5 cm soil-moisture passes & NISAR_Stats_12D' },
    { label: '3D Tile-Boundary Stack', hash: '#3d-stack', desc: 'Interactive 3D UTM plugin layers beside frozen TESSERA' },
    { label: '3D Monsoon Added-Number Filter', hash: '#monsoon', desc: '0-S2 Monsoon Cloud Blackout colored by ALOS L-band RVI' },
    { label: 'Marimo Lab: Monsoon Blackout (0-S2)', hash: '#marimo-monsoon', desc: 'Filter Terrain, Traffic & ALOS numbers live in browser WASM' },
    { label: 'Marimo Lab: Soil Without GWETTOP', hash: '#marimo-no-gwettop', desc: 'D5 sensitivity ablation dropping modeled MERRA-2 wetness' },
    { label: 'Marimo Lab: Open Editable Python Code', hash: '#marimo-code', desc: 'Launch directly with Python cells open for editing & autorun on browser CPU' },
    { label: 'Workbench: 6-Landscape .safetensors Compiler', hash: '#compiler', desc: 'Auto-runs ChannelICCProjector + ForwardWeightCompiler in browser' },
    { label: 'Workbench: Double-Click Similarity Search', hash: '#similarity', desc: '24x24 monsoon village grid with live cosine similarity heatmap' },
    { label: 'Open Letter to NASA & ISRO', hash: '#open-letter', desc: 'Read & sign the 10 m seasonal NISAR COG community request' },
    { label: 'All 36 Locked Primary Tests (Technical)', hash: '#all-36-tests', desc: 'Full 8-family Holm scorecard with site-mean & pooled scores' },
    { label: 'Empirical 108-Site ICC Table', hash: '#icc-table', desc: 'Measured uniform-pixel site ICC across all 8 public streams' },
    { label: 'Social & News Visual Media Kit', hash: '#media', desc: 'All 6 looping GIF animations + 7 print-ready 300-DPI PNGs with captions' },
  ];
  const dlDir = document.getElementById('deeplink-directory')!;
  dlDir.innerHTML = deepLinks
    .map(
      (d) => `
      <div class="deeplink-item">
        <strong>${d.label}</strong>
        <span style="color:var(--muted);">${d.desc}</span>
        <code>${CANONICAL_URL}/${d.hash}</code>
        <div class="btn-row" style="margin:4px 0 0;">
          <button class="btn-link-share dl-open-btn" data-hash="${d.hash}">Open Here</button>
          <button class="btn-link-share dl-copy-btn" data-hash="${d.hash}">Copy Link</button>
        </div>
      </div>
    `,
    )
    .join('');
  dlDir.querySelectorAll<HTMLButtonElement>('.dl-open-btn').forEach((b) => {
    b.addEventListener('click', () => navigateToHash(b.dataset.hash!));
  });
  dlDir.querySelectorAll<HTMLButtonElement>('.dl-copy-btn').forEach((b) => {
    b.addEventListener('click', async () => {
      const fullUrl = `${CANONICAL_URL}/${b.dataset.hash!}`;
      try { await navigator.clipboard.writeText(fullUrl); } catch { /* ignore */ }
      const prev = b.textContent;
      b.classList.add('copied');
      b.textContent = 'Copied!';
      setTimeout(() => { b.classList.remove('copied'); b.textContent = prev; }, 1500);
    });
  });

  // Public Media Gallery (relative ./media/ paths for GitHub Pages + local preview!)
  const items = [
    {
      file: '07_monsoon_embedding_separation.gif',
      title: 'Animation: Monsoon Cloud Blackout (0-S2) Embedding Separation (GIF)',
      desc: 'Real 10 m pixels across 6 Indian landscapes morphing from cloud-blind frozen TESSERA to +22 all-weather numbers (45/48 Indian sites improved, Holm p = 0.00006, 6.20 MiB/tile).',
      lessonHash: '#lesson-1',
      caption: `Monsoon cloud blackout (0-S2): Real 10 m pixels across 6 Indian landscapes. Bolting 22 zero-account all-weather numbers (6.20 MiB mixed median/tile) beside frozen TESSERA v2.0 lifted mean site Macro-F1 from 0.1840 to 0.2687 across 45 of 48 Indian sites (Holm p = 0.00006). Interactive tutorial: ${CANONICAL_URL}/#lesson-1 · Preprint: ${PREPRINT_URL} (AGPL-3.0).`,
    },
    {
      file: '06_regional_shortcut_icc_trap.gif',
      title: 'Animation: The Regional Shortcut Trap (Site ICC) & ChannelICCProjector (GIF)',
      desc: 'Shows how raw regional heat (ICC = 0.836) lets models memorize state climate — and how ChannelICCProjector centres tile means while keeping 210 m local cooling (ICC = 0.00012) intact.',
      lessonHash: '#lesson-3',
      caption: `The Regional Shortcut Trap (Site ICC): Raw regional temperature (ICC = 0.836) tricks models into memorizing state climate instead of land cover. ChannelICCProjector subtracts each tile's unlabeled mean for ICC >= 0.50 while preserving 210 m local cooling (ICC = 0.00012), recovering +0.1122 site Macro-F1 on coarse Class II layers (P3.1, Holm p = 0.01016). Try live: ${CANONICAL_URL}/#lesson-3 · Preprint: ${PREPRINT_URL} (AGPL-3.0).`,
    },
    {
      file: '05_geoplugin_3d_layer_assembly.gif',
      title: 'Animation: 3D Tile-Boundary Layer Assembly (GIF)',
      desc: 'Shows how Class I/III physical plugins attach onto frozen 10 m TESSERA v2.0 via ChannelICCProjector and convex linear readouts (3.7–13.1 KB .safetensors).',
      lessonHash: '#lesson-2',
      caption: `Zero backbone retraining: GeoPlugin snaps free radar, 30 m terrain, thermal cooling, and OSM road layers beside frozen 10 m TESSERA v2.0 on the exact integer UTM grid and compiles 3.7–13.1 KB self-contained .safetensors readout bundles. Interactive tutorial: ${CANONICAL_URL}/#lesson-2 · Preprint: ${PREPRINT_URL} (AGPL-3.0).`,
    },
    {
      file: '01_three_eyes_monsoon_canopy.gif',
      title: 'Animation: Three Satellites Under Monsoon Clouds (GIF)',
      desc: 'Optical cameras stop at clouds, 5.55 cm C-band bounces off upper leaves, and 24.2 cm NISAR L-band reaches wet 5 cm soil and tree trunks.',
      lessonHash: '#lesson-1',
      caption: `Three Eyes Over Monsoon Farmland: Optical sunlight cameras stop at monsoon clouds, short 5.55 cm C-band radar bounces off upper leaves, and 24.2 cm NASA-ISRO NISAR L-band radar reaches wet 5 cm soil and tree trunks. Interactive tutorial: ${CANONICAL_URL}/#lesson-1 · Preprint: ${PREPRINT_URL} (AGPL-3.0).`,
    },
    {
      file: '02_village_grid_400x_zoom.gif',
      title: 'Animation: 200 m Blur vs 400 x 10 m Plots (GIF)',
      desc: '400x finer resolution plus lower 5 cm soil-moisture RMSE (0.0870 multi-plugin vs 0.1175 official 200 m L3_SME2 on n = 70 identical quality-checked passes).',
      lessonHash: '#lesson-4',
      caption: `400x finer detail AND lower soil-moisture error: Inside one 200 m official pixel (4 hectares), 10 m TESSERA + GeoPlugin separates 400 farm-sized cells and lowers pooled 5 cm soil-moisture RMSE from 0.1175 to 0.0870 m³/m³ on identical quality-checked USCRN passes (n = 70). Explore live: ${CANONICAL_URL}/#lesson-4 · Preprint: ${PREPRINT_URL} (AGPL-3.0).`,
    },
    {
      file: '03_twelve_numbers_across_seasons.gif',
      title: 'Animation: 12-Day Repeat Passes into 12 Numbers (GIF)',
      desc: 'How repeat 12-day GCOV bounces and GUNW coherence drops become deterministic NISAR_Stats_12D — beating a 752,545-parameter neural encoder on 11/12 USCRN stations.',
      lessonHash: '#lesson-4',
      caption: `Zero neural training: 12 plain-math radar summaries (NISAR_Stats_12D — backscatter averages, seasonal spreads, vegetation ratio, slope adjustment, and 12-36-day stillness) beat a 752,545-parameter unit-norm radar encoder on 11 of 12 USCRN stations (0.1061 vs 0.1319 m³/m³ RMSE, Holm p = 0.00391). Explore live: ${CANONICAL_URL}/#lesson-4 · Preprint: ${PREPRINT_URL} (AGPL-3.0).`,
    },
    {
      file: '06_regional_shortcut_icc_trap.png',
      title: 'Diagram: Regional Shortcut Trap & ChannelICCProjector (300 DPI PNG)',
      desc: 'Print-ready 3-panel figure comparing raw regional Kelvin climate (ICC = 0.836, faint), tile-centred values (solid), 210 m local cooling (ICC = 0.00012), and verified P3.1 recovery.',
      lessonHash: '#lesson-3',
      caption: `Print-ready figure (300 DPI): Raw regional temperature (ICC = 0.836) vs ChannelICCProjector tile centring vs 210 m local evaporative cooling (ICC = 0.00012) across 6 Indian landscapes, with verified P3.1 16-site F1 recovery (0.1957 -> 0.3079, Holm p = 0.01016). Source: ${CANONICAL_URL}/#lesson-3 · DOI: ${PREPRINT_DOI} (AGPL-3.0).`,
    },
    {
      file: '07_monsoon_embedding_separation.png',
      title: 'Diagram: Monsoon 0-S2 Embedding Separation & 48-Site Result (300 DPI PNG)',
      desc: 'Print-ready verified PCA cloud + 48-site Pan-India scorecard showing 45/48 landscapes improved (0.1840 -> 0.2687 site F1, Holm p = 0.00006, 6.20 MiB/tile).',
      lessonHash: '#lesson-1',
      caption: `Print-ready figure (300 DPI): Real 360-pixel 6-landscape monsoon 0-S2 embedding separation with verified Pan-India 48-site Macro-F1 recovery (0.1840 -> 0.2687, 45/48 sites, Holm p = 0.00006, 6.20 MiB/tile). Source: ${CANONICAL_URL}/#lesson-1 · DOI: ${PREPRINT_DOI} (AGPL-3.0).`,
    },
    {
      file: '05_geoplugin_tile_boundary_stack.png',
      title: 'Diagram: GeoPlugin Tile-Boundary Architecture (300 DPI PNG)',
      desc: 'Complete 10 m integer UTM stack, Provisional Design Recommendations, and 3.7–13.1 KB self-contained .safetensors pipeline.',
      lessonHash: '#lesson-2',
      caption: `Print-ready figure (300 DPI): GeoPlugin tile-boundary architecture attaching Class I/III physical layers beside frozen 10 m TESSERA v2.0 with zero backbone retraining. Source: ${CANONICAL_URL}/#lesson-2 · DOI: ${PREPRINT_DOI} (AGPL-3.0).`,
    },
    {
      file: '04_what_worked_and_what_did_not.png',
      title: 'Diagram: Verified 120-Site, 36-Test Scorecard (300 DPI PNG)',
      desc: 'Confirmed Holm wins across monsoon, soil moisture, canopy height, and 2B-S portability plus honest negatives and simpler baselines.',
      lessonHash: '#lesson-5',
      caption: `Print-ready figure (300 DPI): Complete 120-site, 36-locked-test GeoPlugin scorecard (10/26 multi-sensor Holm wins + 1/4 H2 win, 0 multi-sensor losses, 0.0-diff CPU replay) with transparent negatives. Source: ${CANONICAL_URL}/#lesson-5 · DOI: ${PREPRINT_DOI} (AGPL-3.0).`,
    },
    {
      file: '01_three_eyes_in_the_sky.png',
      title: 'Diagram: Three Eyes in the Sky (300 DPI PNG)',
      desc: 'Print-ready editorial diagram contrasting optical cameras, 5.55 cm C-band, and 24.2 cm L-band radar penetration through clouds and canopy.',
      lessonHash: '#lesson-1',
      caption: `Print-ready figure (300 DPI): Optical Sentinel-2 vs 5.55 cm Sentinel-1 C-band vs 24.2 cm NASA-ISRO NISAR L-band penetration through monsoon clouds, canopy, and top 5 cm soil. Source: ${CANONICAL_URL}/#lesson-1 · DOI: ${PREPRINT_DOI} (AGPL-3.0).`,
    },
    {
      file: '02_field_sharpness_10m_vs_200m.png',
      title: 'Diagram: 10 m vs 200 m Soil Moisture Sharpness (300 DPI PNG)',
      desc: 'Updated with multi-plugin causal 0.0870 m³/m³ benchmark alongside NISAR_Stats_12D and official 200 m L3_SME2.',
      lessonHash: '#lesson-4',
      caption: `Print-ready figure (300 DPI): 400x finer 10 m soil-moisture detail vs official 200 m L3_SME2 with verified USCRN 5 cm probe RMSE bars (12 stations, 164 passes). Source: ${CANONICAL_URL}/#lesson-4 · DOI: ${PREPRINT_DOI} (AGPL-3.0).`,
    },
    {
      file: '03_how_12_numbers_work.png',
      title: 'Diagram: How 12 Plain Radar Numbers Work (300 DPI PNG)',
      desc: 'Print-ready visual breakdown of the 8 GCOV backscatter and 4 GUNW interferometric stillness channels in NISAR_Stats_12D.',
      lessonHash: '#lesson-4',
      caption: `Print-ready figure (300 DPI): How repeat 12-day NISAR passes become 12 deterministic physics numbers (NISAR_Stats_12D) that beat a 752k-parameter neural encoder on 11/12 stations. Source: ${CANONICAL_URL}/#lesson-4 · DOI: ${PREPRINT_DOI} (AGPL-3.0).`,
    },
  ];
  const mediaEl = document.getElementById('media-gallery')!;
  mediaEl.innerHTML = items
    .map(
      (it, idx) => `
      <div class="media-card">
        <img src="./media/${it.file}" alt="${it.title}" loading="lazy" />
        <div class="media-card-body">
          <strong>${it.title}</strong>
          <p style="margin:4px 0 8px; color:var(--muted);">${it.desc}</p>
          <div class="btn-row" style="margin:6px 0 0; gap:6px;">
            <a class="btn-link-share" href="./media/${it.file}" download="${it.file}" style="text-decoration:none;">Download ${it.file.endsWith('.gif') ? 'GIF' : 'PNG'}</a>
            <button class="btn-link-share media-copy-caption-btn" data-media-idx="${idx}" title="Copy ready-to-paste caption & attribution for news articles or social posts">Copy News/Social Caption</button>
            <button class="btn-link-share media-open-lesson-btn" data-hash="${it.lessonHash}" title="Open the matching interactive tutorial lesson">Open Interactive Lesson &rarr;</button>
          </div>
        </div>
      </div>
    `,
    )
    .join('');

  mediaEl.querySelectorAll<HTMLButtonElement>('.media-copy-caption-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const item = items[Number(btn.dataset.mediaIdx)];
      if (!item) return;
      try { await navigator.clipboard.writeText(item.caption); } catch { /* ignore */ }
      const prev = btn.textContent;
      btn.classList.add('copied');
      btn.textContent = 'Caption Copied!';
      setTimeout(() => { btn.classList.remove('copied'); btn.textContent = prev; }, 1600);
    });
  });

  mediaEl.querySelectorAll<HTMLButtonElement>('.media-open-lesson-btn').forEach((btn) => {
    btn.addEventListener('click', () => navigateToHash(btn.dataset.hash!));
  });

  return {
    applyRoute(r: ExplorerRouteState) {
      if (r.view) renderScorecard(r.view, false);
      if (r.usecase) {
        selUse.value = r.usecase;
        renderAdv(false);
      }
      if (r.km !== undefined) inKm.value = String(r.km);
      if (r.stack) selStack.value = r.stack;
      if (r.km !== undefined || r.stack) updatePlanner(false);
    },
  };
}

async function loadVerifiedBundles(): Promise<void> {
  try {
    const [sumRes, smpRes] = await Promise.all([
      fetch('./data/verified_study_summary.json'),
      fetch('./data/verified_geoplugin_sample.json'),
    ]);
    if (sumRes.ok) studySummary = (await sumRes.json()) as StudySummaryBundle;
    if (smpRes.ok) verifiedSample = (await smpRes.json()) as VerifiedSampleBundle;
  } catch {
    // Graceful degradation in headless test environments
  }
}

async function boot(): Promise<void> {
  renderAppShell();
  const setLens = setupAudienceLens();
  const activateTab = setupTabs((tabId) => {
    if (tabId === 'marimo') mountOrUpdateMarimo(false);
    if (tabId === 'workbench' && wbState.mode !== 'none') drawWorkbenchPreview();
  });

  await loadVerifiedBundles();

  const openMarimoWithState = (patch: Partial<ExplorerRouteState>) => {
    routeState = { ...routeState, ...patch, tab: 'marimo', section: 'card-marimo' };
    activateTab('marimo', true);
    syncBrowserHash();
    mountOrUpdateMarimo(true);
    focusSectionById('card-marimo');
  };

  const physicsCtrl = initPhysicsAnd3DTab(openMarimoWithState);
  initWorkbenchTab();
  initMarimoTab();
  initLetterTab();

  let applyRouteFromLocation = (_hash: string, _search = '') => {};
  const studyCtrl = initStudyTab((h) => {
    window.location.hash = h;
    applyRouteFromLocation(h, '');
  });

  // Global header Copy Direct Link button
  document.getElementById('btn-copy-current-link')!.addEventListener('click', (ev) => {
    copyShareUrlWithFeedback(ev.currentTarget as HTMLButtonElement, routeState);
  });

  // Per-card shortcut share buttons
  document.querySelectorAll<HTMLButtonElement>('[data-share-shortcut]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const slug = btn.dataset.shareShortcut!;
      const fullUrl = `${CANONICAL_URL}/#${slug}`;
      try { await navigator.clipboard.writeText(fullUrl); } catch { /* ignore */ }
      const prev = btn.textContent;
      btn.classList.add('copied');
      btn.textContent = 'Link Copied!';
      setTimeout(() => { btn.classList.remove('copied'); btn.textContent = prev; }, 1500);
    });
  });

  applyRouteFromLocation = (hashStr: string, searchStr = '') => {
    if (!hashStr && !searchStr) return;
    const parsed = parseExplorerRoute(hashStr, searchStr);
    const nextRoute: ExplorerRouteState = { ...routeState, ...parsed };
    if (parsed.tab === 'marimo' && parsed.scenario && !parsed.lesson) {
      const matched = MARIMO_SCENARIO_LABELS.find((s) => s.id === parsed.scenario);
      nextRoute.lesson = matched?.lesson;
    }
    routeState = nextRoute;
    if (parsed.lens) setLens(parsed.lens, true);
    activateTab(parsed.tab, true);

    if (parsed.tab === 'physics') {
      physicsCtrl.applyRoute(parsed);
    } else if (parsed.tab === 'workbench') {
      if (parsed.preset) {
        const presetBtn = document.querySelector<HTMLButtonElement>(`.region-preset[data-preset="${parsed.preset}"]`);
        presetBtn?.click();
      }
      if (parsed.cred) {
        (document.getElementById('sel-cred-mode') as HTMLSelectElement).value = parsed.cred;
        updatePolicyBannerUI();
      }
      if (parsed.demo === '6site') {
        document.getElementById('btn-run-real-6site')?.click();
      } else if (parsed.demo === 'uscrn') {
        document.getElementById('btn-run-real-uscrn')?.click();
      } else if (parsed.demo === 'village') {
        document.getElementById('btn-demo-village')?.click();
      }
    } else if (parsed.tab === 'marimo') {
      mountOrUpdateMarimo(true);
    } else if (parsed.tab === 'study') {
      studyCtrl.applyRoute(parsed);
    }

    if (parsed.section) focusSectionById(parsed.section);
  };

  applyRouteFromLocation(window.location.hash, window.location.search);
  window.addEventListener('hashchange', () => {
    applyRouteFromLocation(window.location.hash, '');
  });
}

boot();
