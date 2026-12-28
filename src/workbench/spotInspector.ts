// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Human-Readable Spot Inspector & Live Satellite/Street Basemap Tile Renderer
 * for GeoPlugin & NISAR-TESSERA Tab 2 Region Explorer.
 *
 * Translates any clicked/tapped map cell into:
 *  - Real satellite photo (Esri World Imagery) or street/village map (Carto Voyager)
 *    aligned pixel-for-pixel via Web Mercator to the region's bounding box
 *  - Honest physical-signature ground interpretation (or predicted class) in EN & HI
 *  - Exact matching area coverage (patches, % of block, km², hectares)
 *  - Top defining physical traits vs the rest of the block (with human aliases & percentiles)
 *  - 1-click Google Maps Satellite & OpenStreetMap verification links
 *
 * Author: Amit Kumar <k.a.m.i.t@protonmail.com>
 */

import { getChannelAlias } from '../i18n/channelAliases';
import type { LangId } from '../i18n/translations';

export type BasemapStyle = 'satellite' | 'streets' | 'none';

export interface SpotTraitDiff {
  code: string;
  alias: string;
  rawValue: number;
  areaMean: number;
  zScore: number;
  percentile: number; // 0..100
  directionLabel: string;
  barPct: number; // 5..100 visual bar width
  isHigh: boolean;
}

export interface SpotAnalysisResult {
  pixelIdx: number;
  row: number;
  col: number;
  lon: number;
  lat: number;
  googleMapsUrl: string;
  osmUrl: string;
  predictedLabel?: string;
  observedLabel?: string;
  headline: string;
  explanation: string;
  tags: string[];
  totalCells: number;
  totalAreaKm2: number;
  strongCount: number;
  strongPct: number;
  strongKm2: number;
  moderateCount: number;
  moderatePct: number;
  moderateKm2: number;
  differentCount: number;
  topTraits: SpotTraitDiff[];
}

/** Format geographic area naturally in km² for district blocks or hectares for village grids. */
export function formatAreaHuman(km2: number, lang: LangId): string {
  if (km2 >= 1.0) {
    return `${km2.toFixed(1)} km²`;
  }
  const ha = km2 * 100;
  const unit = lang === 'hi' ? 'हेक्टेयर' : 'ha';
  return ha >= 1 ? `${ha.toFixed(1)} ${unit}` : `${ha.toFixed(2)} ${unit}`;
}

/** Approximate geographic area (km²) of a WGS84 bounding box [minLon, minLat, maxLon, maxLat]. */
export function computeAreaKm2FromBbox(bbox: [number, number, number, number]): number {
  const [minLon, minLat, maxLon, maxLat] = bbox;
  const midLatRad = (((minLat + maxLat) / 2) * Math.PI) / 180;
  const kmPerDegLat = 111.132;
  const kmPerDegLon = 111.32 * Math.cos(midLatRad);
  const heightKm = Math.max(0.01, Math.abs(maxLat - minLat) * kmPerDegLat);
  const widthKm = Math.max(0.01, Math.abs(maxLon - minLon) * kmPerDegLon);
  return widthKm * heightKm;
}

/**
 * Standardized (per-channel z-scored) cosine similarity in [-1, 1].
 * Prevents constant flags or larger-scale channels from drowning out real physical contrasts
 * so matching farms, ponds, ridges, or road corridors stand out sharply.
 */
export function standardizedCosineSimilarity(vectors: number[][], queryIdx: number): Float32Array {
  const N = vectors.length;
  const out = new Float32Array(N);
  if (N === 0 || queryIdx < 0 || queryIdx >= N) return out;
  const D = vectors[0].length;
  if (D === 0) return out;

  const means = new Float64Array(D);
  const stds = new Float64Array(D);
  for (let i = 0; i < N; i++) {
    const v = vectors[i];
    for (let d = 0; d < D; d++) means[d] += Number.isFinite(v[d]) ? v[d] : 0;
  }
  for (let d = 0; d < D; d++) means[d] /= N;

  for (let i = 0; i < N; i++) {
    const v = vectors[i];
    for (let d = 0; d < D; d++) {
      const diff = (Number.isFinite(v[d]) ? v[d] : 0) - means[d];
      stds[d] += diff * diff;
    }
  }
  for (let d = 0; d < D; d++) {
    const s = Math.sqrt(stds[d] / N);
    stds[d] = s > 1e-6 ? s : 0; // constant channels contribute 0
  }

  const qStd = new Float64Array(D);
  let qNormSq = 0;
  for (let d = 0; d < D; d++) {
    if (stds[d] > 0) {
      const z = ((Number.isFinite(vectors[queryIdx][d]) ? vectors[queryIdx][d] : 0) - means[d]) / stds[d];
      qStd[d] = z;
      qNormSq += z * z;
    }
  }
  const qNorm = Math.sqrt(qNormSq);
  if (qNorm < 1e-8) {
    out.fill(1);
    return out;
  }

  for (let i = 0; i < N; i++) {
    let dot = 0;
    let vNormSq = 0;
    const v = vectors[i];
    for (let d = 0; d < D; d++) {
      if (stds[d] > 0) {
        const z = ((Number.isFinite(v[d]) ? v[d] : 0) - means[d]) / stds[d];
        dot += qStd[d] * z;
        vNormSq += z * z;
      }
    }
    const denom = qNorm * (Math.sqrt(vNormSq) || 1);
    out[i] = Math.max(-1, Math.min(1, dot / denom));
  }
  return out;
}

const LAND_CLASS_HI: Record<string, string> = {
  'Flooded Paddy': 'जलमग्न धान / सिंचित खेत',
  'Wet Paddy': 'गीला धान / निचला खेत',
  'Dry Cropland': 'सूखी खेती / ऊपरी खेत',
  'Tree / Orchard': 'पेड़ / बाग़ / वन क्षेत्र',
  'Tree Cover': 'वन / सघन वृक्ष आवरण',
  'Village / Road': 'गाँव / बस्ती / सड़क क्षेत्र',
  'Built-up': 'बस्ती / पक्का निर्माण',
  'Open Water': 'खुला पानी / तालाब / नदी',
  'Permanent Water': 'स्थायी जल-स्रोत',
  'Seasonal Water': 'मौसमी जल-भराव क्षेत्र',
  'Bare / Sparse': 'खाली मिट्टी / बंजर ज़मीन',
};

function translateClassLabel(label: string | undefined, lang: LangId): string | undefined {
  if (!label) return undefined;
  if (lang === 'en') return label;
  return LAND_CLASS_HI[label] ? `${LAND_CLASS_HI[label]} (${label})` : label;
}

function directionText(z: number, percentile: number, lang: LangId): string {
  if (lang === 'hi') {
    if (z >= 1.2) return `क्षेत्र औसत से काफ़ी अधिक (शीर्ष ${Math.max(1, 100 - percentile)}%)`;
    if (z >= 0.45) return `क्षेत्र औसत से अधिक (${percentile}वाँ प्रतिशतक)`;
    if (z <= -1.2) return `क्षेत्र औसत से काफ़ी कम (निचला ${Math.max(1, percentile)}%)`;
    if (z <= -0.45) return `क्षेत्र औसत से कम (${percentile}वाँ प्रतिशतक)`;
    return `क्षेत्र औसत के पास (${percentile}वाँ प्रतिशतक)`;
  }
  if (z >= 1.2) return `Much higher than area avg (Top ${Math.max(1, 100 - percentile)}%)`;
  if (z >= 0.45) return `Higher than area avg (${percentile}th pct)`;
  if (z <= -1.2) return `Much lower than area avg (Bottom ${Math.max(1, percentile)}%)`;
  if (z <= -0.45) return `Lower than area avg (${percentile}th pct)`;
  return `Near area average (${percentile}th pct)`;
}

/** Synthesize a grounded, honest bilingual human description of a clicked spot from its physical vector. */
export function analyzeSelectedSpot(params: {
  queryIdx: number;
  width: number;
  height: number;
  bbox: [number, number, number, number];
  bandNames: string[];
  rows: {
    lon: number;
    lat: number;
    features: number[];
    observed?: string | number;
    predicted?: string | number;
  }[];
  similarityScores: Float32Array;
  lang: LangId;
}): SpotAnalysisResult {
  const { queryIdx, width, height, bbox, bandNames, rows, similarityScores, lang } = params;
  const N = rows.length;
  const row = Math.floor(queryIdx / Math.max(1, width));
  const col = queryIdx % Math.max(1, width);
  const target = rows[queryIdx];
  const lon = target?.lon ?? (bbox[0] + bbox[2]) / 2;
  const lat = target?.lat ?? (bbox[1] + bbox[3]) / 2;
  const D = Math.min(bandNames.length, target?.features.length ?? 0);

  // Per-channel stats across the entire region block
  const zByCode = new Map<string, number>();
  const rawByCode = new Map<string, number>();
  const traits: SpotTraitDiff[] = [];

  for (let d = 0; d < D; d++) {
    const code = bandNames[d];
    // Skip constant validity check flags from top defining physical traits
    const vals: number[] = new Array(N);
    let sum = 0;
    for (let i = 0; i < N; i++) {
      const v = Number.isFinite(rows[i].features[d]) ? rows[i].features[d] : 0;
      vals[i] = v;
      sum += v;
    }
    const mean = sum / Math.max(1, N);
    let sq = 0;
    for (let i = 0; i < N; i++) sq += (vals[i] - mean) * (vals[i] - mean);
    const std = Math.sqrt(sq / Math.max(1, N));
    const rv = vals[queryIdx];
    rawByCode.set(code, rv);
    if (std < 1e-6) {
      zByCode.set(code, 0);
      continue;
    }
    const z = (rv - mean) / std;
    zByCode.set(code, z);

    if (code.includes('valid_flag') || code === 'aspect_sin' || code === 'aspect_cos') {
      continue;
    }

    let leCount = 0;
    for (let i = 0; i < N; i++) if (vals[i] <= rv) leCount++;
    const pct = Math.round((leCount / Math.max(1, N)) * 100);

    traits.push({
      code,
      alias: getChannelAlias(code, lang),
      rawValue: rv,
      areaMean: mean,
      zScore: z,
      percentile: pct,
      directionLabel: directionText(z, pct, lang),
      barPct: Math.max(8, Math.min(100, Math.round((Math.abs(z) / 2.5) * 100))),
      isHigh: z >= 0,
    });
  }

  traits.sort((a, b) => Math.abs(b.zScore) - Math.abs(a.zScore));
  const topTraits = traits.slice(0, 4);

  // Area & match breakdown (strong >= 0.70, moderate 0.35..0.70, different < 0.35)
  const totalAreaKm2 = computeAreaKm2FromBbox(bbox);
  let strongCount = 0;
  let moderateCount = 0;
  let differentCount = 0;
  for (let i = 0; i < N; i++) {
    const s = similarityScores[i] ?? 0;
    if (s >= 0.70) strongCount++;
    else if (s >= 0.35) moderateCount++;
    else differentCount++;
  }
  const strongPct = (strongCount / Math.max(1, N)) * 100;
  const moderatePct = (moderateCount / Math.max(1, N)) * 100;
  const strongKm2 = (strongCount / Math.max(1, N)) * totalAreaKm2;
  const moderateKm2 = (moderateCount / Math.max(1, N)) * totalAreaKm2;

  // Honest physical signature interpretation
  const zSlope = zByCode.get('slope_deg_norm') ?? 0;
  const zTwi = zByCode.get('twi_proxy_norm') ?? 0;
  const zRoad = rawByCode.get('road_presence_10m') ?? 0;
  const zDistHwy = zByCode.get('log_dist_major_arterial_norm') ?? 0;
  const zCo = zByCode.get('lband_co_db_n_mean') ?? zByCode.get('co_db_n_mean') ?? 0;
  const zRvi = zByCode.get('lband_rvi_l_mean') ?? zByCode.get('rvi_l_mean') ?? zByCode.get('alos_rvi_l') ?? 0;
  const zCoh = zByCode.get('lband_coh_median') ?? zByCode.get('coh_median') ?? 0;
  const zCool = zByCode.get('thermal_local_anom_210m') ?? zByCode.get('lst_local_anom_mean') ?? 0;

  const tags: string[] = [];
  if (zRoad > 0.4 || zDistHwy < -0.9) {
    tags.push(lang === 'hi' ? 'सड़क / बस्ती के निकट' : 'Near Road / Settlement');
  }
  if (zSlope >= 0.9) {
    tags.push(lang === 'hi' ? 'ढलानदार / ऊँची ज़मीन' : 'Sloped / Elevated Terrain');
  } else if (zTwi >= 0.7 || zSlope <= -0.6) {
    tags.push(lang === 'hi' ? 'समतल निचला जल-जमाव क्षेत्र' : 'Flat Low-Lying Drainage Basin');
  }
  if (zCo >= 0.75 || zCool <= -0.75) {
    tags.push(lang === 'hi' ? 'अधिक नमी / गीली सतह संकेत' : 'Stronger Wet-Soil / Cooling Signal');
  } else if (zCo <= -0.75 && zRvi <= -0.5) {
    tags.push(lang === 'hi' ? 'शुष्क या खुला सतही क्षेत्र' : 'Drier or Open Surface');
  }
  if (zRvi >= 0.75) {
    tags.push(lang === 'hi' ? 'घनी फ़सल या वृक्ष आवरण' : 'Denser Crop or Tree Canopy');
  }
  if (zCoh >= 0.8) {
    tags.push(lang === 'hi' ? 'स्थिर ज़मीन (पक्की / सूखी सतह)' : 'Steady Ground (Built / Bare / Dry)');
  } else if (zCoh <= -0.8) {
    tags.push(lang === 'hi' ? 'परिवर्तनशील सतह (पानी / खेती बदलाव)' : 'Active Surface (Water / Crop Change)');
  }

  const predRaw = target?.predicted !== undefined ? String(target.predicted) : undefined;
  const obsRaw = target?.observed !== undefined ? String(target.observed) : undefined;
  const predDisp = translateClassLabel(predRaw, lang);
  const obsDisp = translateClassLabel(obsRaw, lang);

  let headline = '';
  let explanation = '';

  const strongAreaStr = formatAreaHuman(strongKm2, lang);
  const totalAreaStr = formatAreaHuman(totalAreaKm2, lang);

  if (predDisp) {
    headline =
      lang === 'hi'
        ? `अनुमानित भूमि प्रकार: ${predDisp}`
        : `Estimated Ground Type: ${predDisp}`;
    const matchNote =
      obsDisp && obsDisp !== predDisp
        ? lang === 'hi'
          ? ` (नमूना संदर्भ: ${obsDisp})`
          : ` (reference label: ${obsDisp})`
        : '';
    explanation =
      lang === 'hi'
        ? `इस स्थान का रडार और भौतिक पैटर्न पूरे क्षेत्र के ${strongPct.toFixed(1)}% हिस्से (~${strongAreaStr}) से मज़बूती से मेल खाता है${matchNote}। नीचे दिए मुख्य संकेतक बताते हैं कि यह जगह बाकी क्षेत्र से क्यों अलग दिखती है।`
        : `This spot's radar and physical signature strongly matches ${strongPct.toFixed(1)}% of this block (~${strongAreaStr})${matchNote}. The bars below explain which real-world ground measurements make these patches stand out.`;
  } else if (tags.length > 0) {
    headline =
      lang === 'hi'
        ? `भौतिक संकेत: ${tags.slice(0, 2).join(' · ')}`
        : `Physical Signature: ${tags.slice(0, 2).join(' · ')}`;
    explanation =
      lang === 'hi'
        ? `बिना किसी पूर्व लेबल के, रडार, ढलान, ठंडक और सड़क डेटा के आधार पर इस स्थान जैसा पैटर्न इस ${totalAreaStr} खंड के ${strongPct.toFixed(1)}% हिस्से (~${strongAreaStr}) में पाया गया। वास्तविक दृश्य पुष्टि के लिए ऊपर "सैटेलाइट फ़ोटो" चालू करें या नीचे Google Maps लिंक खोलें।`
        : `Inferred directly from live terrain, road, cooling, and L-band radar layers (unlabeled). About ${strongPct.toFixed(1)}% of this ${totalAreaStr} area (~${strongAreaStr}) shares this same physical signature. Toggle "Satellite Photo" above or open Google Maps below to visually verify what sits on the ground.`;
  } else {
    headline =
      lang === 'hi'
        ? 'सामान्य मिश्रित भूमि क्षेत्र (क्षेत्र औसत के निकट)'
        : 'Typical Mixed Landscape Patch (Near Area Average)';
    explanation =
      lang === 'hi'
        ? `यह स्थान पूरे क्षेत्र के औसत गुणों के निकट है और ${strongPct.toFixed(1)}% हिस्से (~${strongAreaStr}) से मज़बूती से मेल खाता है। अधिक विशिष्ट तुलना के लिए किसी नदी, सड़क, पहाड़ी या गहरे रंग के खेत पर क्लिक करें।`
        : `This location sits close to the area's average profile and strongly matches ${strongPct.toFixed(1)}% of the block (~${strongAreaStr}). Click a distinct road, river, hillside, or dark/bright field to isolate sharper land patterns.`;
  }

  return {
    pixelIdx: queryIdx,
    row,
    col,
    lon,
    lat,
    googleMapsUrl: `https://www.google.com/maps/@?api=1&map_action=map&center=${lat.toFixed(6)},${lon.toFixed(6)}&zoom=16&basemap=satellite`,
    osmUrl: `https://www.openstreetmap.org/?mlat=${lat.toFixed(6)}&mlon=${lon.toFixed(6)}#map=15/${lat.toFixed(6)}/${lon.toFixed(6)}`,
    predictedLabel: predDisp,
    observedLabel: obsDisp,
    headline,
    explanation,
    tags,
    totalCells: N,
    totalAreaKm2,
    strongCount,
    strongPct,
    strongKm2,
    moderateCount,
    moderatePct,
    moderateKm2,
    differentCount,
    topTraits,
  };
}

// ============================================================================
// Web Mercator Real Basemap Tile Loader (Esri World Imagery & Carto Voyager)
// ============================================================================

const basemapCache = new Map<string, HTMLCanvasElement>();

function lonToMercX(lon: number, zoom: number): number {
  return ((lon + 180) / 360) * Math.pow(2, zoom);
}

function latToMercY(lat: number, zoom: number): number {
  const clamped = Math.max(-85.0511, Math.min(85.0511, lat));
  const rad = (clamped * Math.PI) / 180;
  return ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * Math.pow(2, zoom);
}

function pickZoomForBbox(bbox: [number, number, number, number], targetPx: number): number {
  const lonSpan = Math.max(0.005, Math.abs(bbox[2] - bbox[0]));
  const ideal = Math.round(Math.log2((targetPx * 360) / (256 * lonSpan)));
  return Math.max(8, Math.min(15, ideal));
}

function tileUrl(style: 'satellite' | 'streets', z: number, x: number, y: number): string {
  if (style === 'satellite') {
    return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
  }
  return `https://a.basemaps.cartocdn.com/rastertiles/voyager/${z}/${x}/${y}.png`;
}

function loadTileImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = setTimeout(() => resolve(null), 6000);
    img.onload = () => {
      clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

/**
 * Fetches and composites real Web Mercator map tiles cropped cleanly to `bbox`
 * onto an offscreen canvas (`width × height`), cached per `(style, bbox)`.
 * Returns `null` silently in offline / headless environments.
 */
export async function getBasemapCanvasForBbox(
  bbox: [number, number, number, number],
  style: BasemapStyle,
  width: number,
  height: number,
): Promise<HTMLCanvasElement | null> {
  if (style === 'none' || typeof document === 'undefined' || typeof Image === 'undefined') {
    return null;
  }
  const key = `${style}:${bbox.map((v) => v.toFixed(4)).join(',')}:${width}x${height}`;
  const cached = basemapCache.get(key);
  if (cached) return cached;

  const [minLon, minLat, maxLon, maxLat] = bbox;
  const z = pickZoomForBbox(bbox, Math.max(width, height));
  const xMinF = lonToMercX(minLon, z);
  const xMaxF = lonToMercX(maxLon, z);
  const yTopF = latToMercY(maxLat, z);
  const yBotF = latToMercY(minLat, z);

  const txMin = Math.floor(xMinF);
  const txMax = Math.floor(xMaxF);
  const tyMin = Math.floor(yTopF);
  const tyMax = Math.floor(yBotF);
  const maxTileIdx = (1 << z) - 1;

  // Guard against huge tile grids if a user enters a massive custom bbox
  if ((txMax - txMin + 1) * (tyMax - tyMin + 1) > 16) {
    return null;
  }

  const jobs: { tx: number; ty: number; p: Promise<HTMLImageElement | null> }[] = [];
  for (let ty = tyMin; ty <= tyMax; ty++) {
    for (let tx = txMin; tx <= txMax; tx++) {
      const wx = ((tx % (maxTileIdx + 1)) + (maxTileIdx + 1)) % (maxTileIdx + 1);
      const wy = Math.max(0, Math.min(maxTileIdx, ty));
      jobs.push({ tx, ty, p: loadTileImage(tileUrl(style, z, wx, wy)) });
    }
  }

  const imgs = await Promise.all(jobs.map((j) => j.p));
  const anyLoaded = imgs.some((im) => im !== null);
  if (!anyLoaded) return null;

  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const ctx = off.getContext('2d');
  if (!ctx) return null;

  const spanX = Math.max(1e-6, xMaxF - xMinF);
  const spanY = Math.max(1e-6, yBotF - yTopF);

  jobs.forEach((job, idx) => {
    const im = imgs[idx];
    if (!im) return;
    const dx = ((job.tx - xMinF) / spanX) * width;
    const dy = ((job.ty - yTopF) / spanY) * height;
    const dw = (1 / spanX) * width;
    const dh = (1 / spanY) * height;
    ctx.drawImage(im, dx, dy, dw + 0.8, dh + 0.8);
  });

  basemapCache.set(key, off);
  return off;
}
