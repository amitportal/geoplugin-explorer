// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Client-Side GeoPlugin Tile-Boundary Contract, Provisional Design Bounds Auditor,
 * ChannelICCProjector, Convex ForwardWeightCompiler (.safetensors writer),
 * Seeded K-Means Auto-Clustering, and Instant Cosine Similarity Search.
 *
 * Numerically matches `src/geoplugin/{spec,bounds,weight_compiler}.py` (GeoPlugin v0.4.0).
 * Executes 100% locally in the user's browser with zero server-side ML compute.
 *
 * Author: Amit Kumar <k.a.m.i.t@protonmail.com>
 */

import { computeMacroF1, fitLogisticProbe } from './localProbes';
import {
  GEOPLUGIN_SPEC_VERSION,
  VALID_UTM_CRS_RE,
  validateGeoPluginManifestObject,
  type GeoPluginManifest,
  type ScaleType,
  type SpatialClass,
  type TemporalMode,
} from './manifestSchema';

export {
  GEOPLUGIN_SPEC_VERSION,
  VALID_UTM_CRS_RE,
  validateGeoPluginManifestObject,
  type GeoPluginManifest,
  type ScaleType,
  type SpatialClass,
  type TemporalMode,
};
export const SITE_ICC_SHORTCUT_THRESHOLD = 0.50;
export const TILE_CENTRING_REL_TOL = 1e-6;

export interface UtmGridSnap {
  epsg: string;
  zone: number;
  hemisphere: 'N' | 'S';
  originXM: number;
  originYM: number;
  widthPx: number;
  heightPx: number;
  pixelSizeM: number;
  areaKm2: number;
}

/**
 * Project WGS84 lon/lat to approximate UTM easting/northing (WGS84 ellipsoid series)
 * and snap origin strictly to integer multiples of 10 m (`origin % 10 === 0`).
 */
export function wgs84ToUtmMeters(lon: number, lat: number, forcedZone?: number): {
  easting: number;
  northing: number;
  zone: number;
  hemisphere: 'N' | 'S';
} {
  const zone = forcedZone ?? Math.max(1, Math.min(60, Math.floor((lon + 180) / 6) + 1));
  const hemisphere: 'N' | 'S' = lat >= 0 ? 'N' : 'S';
  const a = 6378137.0;
  const f = 1 / 298.257223563;
  const e2 = 2 * f - f * f;
  const ep2 = e2 / (1 - e2);
  const k0 = 0.9996;

  const latRad = (lat * Math.PI) / 180;
  const lonRad = (lon * Math.PI) / 180;
  const lon0 = (((zone - 1) * 6 - 180 + 3) * Math.PI) / 180;

  const sinLat = Math.sin(latRad);
  const cosLat = Math.cos(latRad);
  const tanLat = Math.tan(latRad);

  const N = a / Math.sqrt(1 - e2 * sinLat * sinLat);
  const T = tanLat * tanLat;
  const C = ep2 * cosLat * cosLat;
  const A = cosLat * (lonRad - lon0);

  const M =
    a *
    ((1 - e2 / 4 - (3 * e2 * e2) / 64 - (5 * e2 * e2 * e2) / 256) * latRad -
      ((3 * e2) / 8 + (3 * e2 * e2) / 32 + (45 * e2 * e2 * e2) / 1024) * Math.sin(2 * latRad) +
      ((15 * e2 * e2) / 256 + (45 * e2 * e2 * e2) / 1024) * Math.sin(4 * latRad) -
      ((35 * e2 * e2 * e2) / 3072) * Math.sin(6 * latRad));

  const easting =
    k0 *
      N *
      (A +
        ((1 - T + C) * A ** 3) / 6 +
        ((5 - 18 * T + T * T + 72 * C - 58 * ep2) * A ** 5) / 120) +
    500000.0;

  let northing =
    k0 *
    (M +
      N *
        tanLat *
        ((A * A) / 2 +
          ((5 - T + 9 * C + 4 * C * C) * A ** 4) / 24 +
          ((61 - 58 * T + T * T + 600 * C - 330 * ep2) * A ** 6) / 720));
  if (lat < 0) northing += 10000000.0;

  return { easting, northing, zone, hemisphere };
}

export function snapBboxTo10mUtmGrid(bbox: [number, number, number, number]): UtmGridSnap {
  const [minLon, minLat, maxLon, maxLat] = bbox;
  const midLon = (minLon + maxLon) / 2;
  const midLat = (minLat + maxLat) / 2;
  const center = wgs84ToUtmMeters(midLon, midLat);
  const sw = wgs84ToUtmMeters(minLon, minLat, center.zone);
  const ne = wgs84ToUtmMeters(maxLon, maxLat, center.zone);

  const originXM = Math.floor(Math.min(sw.easting, ne.easting) / 10) * 10;
  const maxXM = Math.ceil(Math.max(sw.easting, ne.easting) / 10) * 10;
  const minYM = Math.floor(Math.min(sw.northing, ne.northing) / 10) * 10;
  const originYM = Math.ceil(Math.max(sw.northing, ne.northing) / 10) * 10;

  const widthPx = Math.max(1, Math.round((maxXM - originXM) / 10));
  const heightPx = Math.max(1, Math.round((originYM - minYM) / 10));
  const epsg = `${center.hemisphere === 'N' ? 'EPSG:326' : 'EPSG:327'}${String(center.zone).padStart(2, '0')}`;
  const areaKm2 = (widthPx * 10 * heightPx * 10) / 1e6;

  return {
    epsg,
    zone: center.zone,
    hemisphere: center.hemisphere,
    originXM,
    originYM,
    widthPx,
    heightPx,
    pixelSizeM: 10,
    areaKm2,
  };
}

export function buildGeoPluginManifest(params: {
  pluginId: string;
  spatialClass: SpatialClass;
  nativeSupportRadiusM: number;
  bbox: [number, number, number, number];
  channelNames: string[];
  units?: string[];
  validityChannelIndices: number[];
  temporalMode: TemporalMode;
  timeWindowUtc: [string, string];
  gridWidthPx?: number;
  gridHeightPx?: number;
  scaleType?: ScaleType;
  sourceProvenance?: Record<string, unknown>;
}): GeoPluginManifest {
  const utm = snapBboxTo10mUtmGrid(params.bbox);
  const units =
    params.units && params.units.length === params.channelNames.length
      ? [...params.units]
      : params.channelNames.map(() => 'normalized');
  return {
    plugin_id: params.pluginId,
    spec_version: GEOPLUGIN_SPEC_VERSION,
    spatial_class: params.spatialClass,
    native_support_radius_m: params.nativeSupportRadiusM,
    scale_type: params.scaleType ?? 'metric_preserving',
    temporal_mode: params.temporalMode,
    grid_crs: utm.epsg,
    pixel_size_m: 10.0,
    origin_x_m: utm.originXM,
    origin_y_m: utm.originYM,
    shape_hw: [params.gridHeightPx ?? utm.heightPx, params.gridWidthPx ?? utm.widthPx],
    start_utc: params.timeWindowUtc[0],
    end_utc: params.timeWindowUtc[1],
    channel_names: [...params.channelNames],
    units,
    validity_channel_indices: [...params.validityChannelIndices],
    source_provenance: {
      license: 'AGPL-3.0-or-later',
      author: 'Amit Kumar <k.a.m.i.t@protonmail.com>',
      generator: 'GeoPlugin_Explorer_Browser',
      bbox_wgs84: params.bbox,
      ...(params.sourceProvenance ?? {}),
    },
    requires_site_centring_audit: params.nativeSupportRadiusM >= 1000.0,
  };
}

export interface BoundsAuditResult {
  manifestValid: boolean;
  utmSnapped10m: boolean;
  finite100Pct: boolean;
  supportUnder1000m: boolean;
  nonClassII: boolean;
  metricPreserving: boolean;
  directAdditivePass: boolean;
  recommendedMode: 'direct_pixel_additive' | 'temporal_causal_or_site_centred';
  meanIcc: number;
  maxIcc: number;
  channelIcc: number[];
  flaggedChannels: number[];
  issues: string[];
}

export function computeChannelSiteIcc(
  features: number[][],
  siteIds: string[],
  uniformMask?: number[],
): { iccPerChannel: number[]; meanIcc: number; maxIcc: number; nSites: number } {
  const N = features.length;
  if (N === 0) return { iccPerChannel: [], meanIcc: 0, maxIcc: 0, nSites: 0 };
  const D = features[0].length;

  const bySite = new Map<string, number[][]>();
  for (let i = 0; i < N; i++) {
    if (uniformMask && !(uniformMask[i] > 0)) continue;
    const s = siteIds[i];
    const arr = bySite.get(s) ?? [];
    arr.push(features[i]);
    bySite.set(s, arr);
  }
  // Fallback if uniformMask had fewer than 2 rows per site
  if (bySite.size < 2) {
    bySite.clear();
    for (let i = 0; i < N; i++) {
      const s = siteIds[i];
      const arr = bySite.get(s) ?? [];
      arr.push(features[i]);
      bySite.set(s, arr);
    }
  }

  const validSites = Array.from(bySite.values()).filter((rows) => rows.length >= 2);
  if (validSites.length < 2) {
    return {
      iccPerChannel: new Array<number>(D).fill(0),
      meanIcc: 0,
      maxIcc: 0,
      nSites: validSites.length,
    };
  }

  const siteMeans: number[][] = [];
  const withinVars: number[][] = [];
  for (const rows of validSites) {
    const m = new Array<number>(D).fill(0);
    for (const r of rows) {
      for (let d = 0; d < D; d++) m[d] += r[d];
    }
    for (let d = 0; d < D; d++) m[d] /= rows.length;

    const v = new Array<number>(D).fill(0);
    for (const r of rows) {
      for (let d = 0; d < D; d++) {
        const diff = r[d] - m[d];
        v[d] += diff * diff;
      }
    }
    for (let d = 0; d < D; d++) v[d] /= Math.max(1, rows.length - 1);
    siteMeans.push(m);
    withinVars.push(v);
  }

  const S = validSites.length;
  const iccPerChannel = new Array<number>(D).fill(0);
  let sumIcc = 0;
  let maxIcc = 0;

  for (let d = 0; d < D; d++) {
    let gm = 0;
    let vw = 0;
    for (let s = 0; s < S; s++) {
      gm += siteMeans[s][d];
      vw += withinVars[s][d];
    }
    gm /= S;
    vw /= S;

    let vb = 0;
    for (let s = 0; s < S; s++) {
      const diff = siteMeans[s][d] - gm;
      vb += diff * diff;
    }
    vb /= Math.max(1, S - 1);

    const tot = vb + vw;
    const icc = tot > 1e-12 ? Math.max(0, Math.min(1, vb / tot)) : 0;
    iccPerChannel[d] = Number(icc.toFixed(5));
    sumIcc += icc;
    if (icc > maxIcc) maxIcc = icc;
  }

  return {
    iccPerChannel,
    meanIcc: Number((sumIcc / D).toFixed(4)),
    maxIcc: Number(maxIcc.toFixed(4)),
    nSites: S,
  };
}

/**
 * Exact TypeScript port of `fit_transform_channel_icc_projection` (`geoplugin/weight_compiler.py`):
 * Computes per-channel site ICC on training-site uniform pixels only, keeps low-ICC channels bit-identical,
 * and projects high-ICC channels (`>= threshold`) orthogonal to each tile's own uniform-pixel mean,
 * zeroing site-constant channels within `TILE_CENTRING_REL_TOL` (`1e-6`).
 */
export function applyChannelIccProjector(
  features: number[][],
  siteIds: string[],
  uniformMask?: number[],
  iccThreshold = SITE_ICC_SHORTCUT_THRESHOLD,
  precomputedFlaggedIndices?: number[],
  minUniformRef = 2,
): {
  projected: number[][];
  iccPerChannel: number[];
  flaggedIndices: number[];
  meanIcc: number;
  maxIcc: number;
  minUniformRef: number;
} {
  const { iccPerChannel, meanIcc, maxIcc } = computeChannelSiteIcc(features, siteIds, uniformMask);
  const flaggedIndices =
    precomputedFlaggedIndices !== undefined
      ? [...precomputedFlaggedIndices]
      : iccPerChannel
          .map((v, i) => (v >= iccThreshold ? i : -1))
          .filter((i) => i >= 0);

  const projected = features.map((r) => [...r]);
  if (flaggedIndices.length === 0) {
    return { projected, iccPerChannel, flaggedIndices, meanIcc, maxIcc, minUniformRef };
  }

  const uniqSites = Array.from(new Set(siteIds));
  for (const s of uniqSites) {
    const allIdx: number[] = [];
    const refRows: number[][] = [];
    for (let i = 0; i < features.length; i++) {
      if (siteIds[i] !== s) continue;
      allIdx.push(i);
      if (!uniformMask || uniformMask[i] > 0) refRows.push(features[i]);
    }
    const useRows = refRows.length >= minUniformRef ? refRows : allIdx.map((idx) => features[idx]);
    for (const ch of flaggedIndices) {
      let sum = 0;
      for (const r of useRows) sum += r[ch];
      const mean = sum / Math.max(1, useRows.length);

      let minV = Infinity;
      let maxV = -Infinity;
      let maxAbsDiff = 0;
      for (const idx of allIdx) {
        const v = features[idx][ch];
        if (v < minV) minV = v;
        if (v > maxV) maxV = v;
        const absD = Math.abs(v - mean);
        if (absD > maxAbsDiff) maxAbsDiff = absD;
      }
      const tol = TILE_CENTRING_REL_TOL * Math.max(1.0, Math.abs(mean));
      const isConst = maxV - minV <= tol || maxAbsDiff <= tol;
      for (const idx of allIdx) {
        projected[idx][ch] = isConst ? 0.0 : features[idx][ch] - mean;
      }
    }
  }
  return { projected, iccPerChannel, flaggedIndices, meanIcc, maxIcc, minUniformRef };
}

export function validateGeoPluginBounds(
  manifest: GeoPluginManifest,
  features?: number[][],
  siteIds?: string[],
  uniformMask?: number[],
): BoundsAuditResult {
  const schemaCheck = validateGeoPluginManifestObject(manifest);
  const issues: string[] = [...schemaCheck.errors];

  const utmSnapped10m =
    typeof manifest.grid_crs === 'string' &&
    VALID_UTM_CRS_RE.test(manifest.grid_crs) &&
    Math.abs(manifest.pixel_size_m - 10.0) < 1e-6 &&
    (Math.abs(manifest.origin_x_m % 10) <= 1e-6 || Math.abs(Math.abs(manifest.origin_x_m % 10) - 10) <= 1e-6) &&
    (Math.abs(manifest.origin_y_m % 10) <= 1e-6 || Math.abs(Math.abs(manifest.origin_y_m % 10) - 10) <= 1e-6);
  if (!utmSnapped10m && !issues.some((s) => s.includes('grid_crs') || s.includes('origin_'))) {
    issues.push('Grid must use projected 10.0 m UTM (EPSG:32601-32660 / 32701-32760) with origins snapped to multiples of 10 m.');
  }

  const supportUnder1000m = manifest.native_support_radius_m < 1000;
  const nonClassII = manifest.spatial_class !== 'class_2_coarse_forcing';
  const metricPreserving = manifest.scale_type === 'metric_preserving';
  if (!supportUnder1000m || !nonClassII) {
    issues.push('Coarse spatial support (>= 1000 m or Class II): route via causal temporal forcing or site centring.');
  }

  let finite100Pct = true;
  let channelIcc: number[] = [];
  let meanIcc = 0;
  let maxIcc = 0;
  let flaggedChannels: number[] = [];

  let iccMeasured = false;
  if (features && features.length > 0) {
    for (let i = 0; i < features.length; i++) {
      for (let d = 0; d < features[i].length; d++) {
        if (!Number.isFinite(features[i][d])) {
          finite100Pct = false;
          break;
        }
      }
      if (!finite100Pct) break;
    }
    if (!finite100Pct) issues.push('Non-finite NaN or Infinity values detected in plugin feature array.');

    if (siteIds && siteIds.length === features.length) {
      const prof = computeChannelSiteIcc(features, siteIds, uniformMask);
      if (prof.nSites >= 2) {
        iccMeasured = true;
        channelIcc = prof.iccPerChannel;
        meanIcc = prof.meanIcc;
        maxIcc = prof.maxIcc;
        flaggedChannels = channelIcc
          .map((v, idx) => (v >= SITE_ICC_SHORTCUT_THRESHOLD ? idx : -1))
          .filter((idx) => idx >= 0);
        if (flaggedChannels.length > 0) {
          issues.push(
            `${flaggedChannels.length}/${channelIcc.length} channel(s) reached site ICC >= 0.50 (max ICC = ${maxIcc.toFixed(3)}): apply ChannelICCProjector.`,
          );
        }
      }
    }
  }
  if (!iccMeasured) {
    issues.push('UNMEASURED_SITE_ICC_REQUIRES_ARRAY_AUDIT: supply multi-site uniform pixels to audit site ICC before direct attachment.');
  }

  const directAdditivePass =
    schemaCheck.valid && utmSnapped10m && finite100Pct && supportUnder1000m && nonClassII && iccMeasured && maxIcc < SITE_ICC_SHORTCUT_THRESHOLD;

  return {
    manifestValid: schemaCheck.valid,
    utmSnapped10m,
    finite100Pct,
    supportUnder1000m,
    nonClassII,
    metricPreserving,
    directAdditivePass,
    recommendedMode: directAdditivePass ? 'direct_pixel_additive' : 'temporal_causal_or_site_centred',
    meanIcc,
    maxIcc,
    channelIcc,
    flaggedChannels,
    issues,
  };
}

export interface CompiledDualBlockWeights {
  classes: string[];
  dHost: number;
  dPlugin: number;
  selectedTau: number;
  hostOnlyMacroF1: number;
  compiledMacroF1: number;
  cvByTau: { tau: number; macroF1: number }[];
  wHostRaw: Float64Array; // [K * dHost]
  wPluginRaw: Float64Array; // [K * dPlugin]
  biasRaw: Float64Array; // [K]
  safetensorsBytes: number;
  safetensorsBuffer: ArrayBuffer;
  predict: (z: number[], s: number[]) => string;
}

/**
 * Serialize compiled raw-feature linear readout weights into the standard Hugging Face `.safetensors`
 * binary format (`[8-byte uint64 header_len][JSON header][contiguous little-endian raw tensor buffers]`).
 */
export function writeSafetensorsBuffer(
  tensors: Record<string, { dtype: 'F64' | 'I64'; shape: number[]; data: Float64Array | BigInt64Array }>,
  metadata: Record<string, string>,
): ArrayBuffer {
  const headerObj: Record<string, unknown> = { __metadata__: metadata };
  let byteOffset = 0;
  const orderedNames = Object.keys(tensors).sort();

  for (const name of orderedNames) {
    const t = tensors[name];
    const byteLen = t.data.byteLength;
    headerObj[name] = {
      dtype: t.dtype,
      shape: t.shape,
      data_offsets: [byteOffset, byteOffset + byteLen],
    };
    byteOffset += byteLen;
  }

  const headerBytes = new TextEncoder().encode(JSON.stringify(headerObj));
  const totalSize = 8 + headerBytes.byteLength + byteOffset;
  const out = new ArrayBuffer(totalSize);
  const dv = new DataView(out);
  dv.setBigUint64(0, BigInt(headerBytes.byteLength), true);

  const u8 = new Uint8Array(out);
  u8.set(headerBytes, 8);

  let cursor = 8 + headerBytes.byteLength;
  for (const name of orderedNames) {
    const t = tensors[name];
    const srcBytes = new Uint8Array(t.data.buffer, t.data.byteOffset, t.data.byteLength);
    u8.set(srcBytes, cursor);
    cursor += srcBytes.byteLength;
  }
  return out;
}

export function parseSafetensorsHeader(buffer: ArrayBuffer): {
  headerByteLen: number;
  header: Record<string, unknown>;
} {
  const dv = new DataView(buffer);
  const headerByteLen = Number(dv.getBigUint64(0, true));
  const jsonStr = new TextDecoder().decode(new Uint8Array(buffer, 8, headerByteLen));
  return { headerByteLen, header: JSON.parse(jsonStr) };
}

export interface CompiledWeightsMetadataInput {
  featureChannelNames?: string[];
  projectedChannelIndices?: number[];
  minUniformRef?: number;
  tileCentringRelTol?: number;
  hostDim?: number;
  hostCheckpoint?: string;
  pluginStack?: string;
  compiler?: string;
}

/**
 * Browser-side Convex ForwardWeightCompiler:
 * Evaluates dual-block plugin gain `tau` across spatially grouped folds, folds standardizers + `tau`
 * into compact raw-feature matrices (`w_host_raw`, `w_plugin_raw`, `bias_raw`), and packs a `< 20 KB`
 * self-contained `.safetensors` readout bundle (including channel order, ICC projection indices,
 * and tile-centring metadata matching `geoplugin.weight_compiler.predict_from_self_contained_safetensors`).
 */
export function compileForwardWeights(
  zHost: number[][],
  sPlugin: number[][],
  labels: string[],
  siteGroups: string[],
  tauGrid: number[] = [0.0, 0.35, 0.65, 1.0, 1.45],
  bundleMeta?: CompiledWeightsMetadataInput,
): CompiledDualBlockWeights {
  const N = zHost.length;
  const dHost = zHost[0].length;
  const dPlugin = sPlugin[0].length;
  const classes = Array.from(new Set(labels)).sort();
  const uniqSites = Array.from(new Set(siteGroups)).sort();

  const cvByTau: { tau: number; macroF1: number }[] = [];

  for (const tau of tauGrid) {
    const oofPreds = new Array<string>(N).fill(classes[0]);
    const folds = uniqSites.length >= 2 ? uniqSites : ['__kfold_0', '__kfold_1', '__kfold_2'];

    for (let f = 0; f < folds.length; f++) {
      const trX: number[][] = [];
      const trY: string[] = [];
      const teIdx: number[] = [];

      for (let i = 0; i < N; i++) {
        const isTest = uniqSites.length >= 2 ? siteGroups[i] === folds[f] : i % folds.length === f;
        const feat = tau > 0 ? [...zHost[i], ...sPlugin[i].map((v) => v * tau)] : [...zHost[i]];
        if (isTest) {
          teIdx.push(i);
        } else {
          trX.push(feat);
          trY.push(labels[i]);
        }
      }
      if (teIdx.length === 0 || new Set(trY).size < 2) continue;
      const m = fitLogisticProbe(trX, trY, 1.0, 140);
      for (const idx of teIdx) {
        const feat = tau > 0 ? [...zHost[idx], ...sPlugin[idx].map((v) => v * tau)] : [...zHost[idx]];
        oofPreds[idx] = m.predict(feat).label;
      }
    }
    const f1 = computeMacroF1(labels, oofPreds, classes);
    cvByTau.push({ tau, macroF1: Number(f1.toFixed(4)) });
  }

  let bestEntry = cvByTau[0];
  for (const entry of cvByTau) {
    if (entry.macroF1 > bestEntry.macroF1 + 0.002) {
      bestEntry = entry;
    }
  }
  const hostOnlyMacroF1 = cvByTau.find((c) => c.tau === 0)?.macroF1 ?? cvByTau[0].macroF1;
  const selectedTau = bestEntry.tau;

  const fullX = zHost.map((z, i) =>
    selectedTau > 0 ? [...z, ...sPlugin[i].map((v) => v * selectedTau)] : [...z],
  );
  const fullModel = fitLogisticProbe(fullX, labels, 1.0, 180);

  const K = fullModel.classes.length;
  const wHostRaw = new Float64Array(K * dHost);
  const wPluginRaw = new Float64Array(K * dPlugin);
  const biasRaw = new Float64Array(K);

  for (let k = 0; k < K; k++) {
    let b = fullModel.biases[k];
    for (let d = 0; d < dHost; d++) {
      const wRaw = fullModel.weights[k][d] / fullModel.stds[d];
      wHostRaw[k * dHost + d] = wRaw;
      b -= wRaw * fullModel.means[d];
    }
    if (selectedTau > 0) {
      for (let d = 0; d < dPlugin; d++) {
        const idx = dHost + d;
        const wRaw = (fullModel.weights[k][idx] * selectedTau) / fullModel.stds[idx];
        wPluginRaw[k * dPlugin + d] = wRaw;
        b -= wRaw * (fullModel.means[idx] / selectedTau);
      }
    }
    biasRaw[k] = b;
  }

  const featureChannelNames =
    bundleMeta?.featureChannelNames && bundleMeta.featureChannelNames.length === dPlugin
      ? [...bundleMeta.featureChannelNames]
      : Array.from({ length: dPlugin }, (_, i) => `ch_${i}`);
  const projectedChannelIndices = (bundleMeta?.projectedChannelIndices ?? []).filter(
    (idx) => Number.isInteger(idx) && idx >= 0 && idx < dPlugin,
  );
  const minUniformRef = bundleMeta?.minUniformRef ?? 2;
  const tileCentringRelTol = bundleMeta?.tileCentringRelTol ?? TILE_CENTRING_REL_TOL;

  const classIdxArr = BigInt64Array.from(fullModel.classes.map((_, i) => BigInt(i)));
  const safetensorsBuffer = writeSafetensorsBuffer(
    {
      classes: { dtype: 'I64', shape: [K], data: classIdxArr },
      w_host_raw: { dtype: 'F64', shape: [K, dHost], data: wHostRaw },
      w_plugin_raw: { dtype: 'F64', shape: [K, dPlugin], data: wPluginRaw },
      bias_raw: { dtype: 'F64', shape: [K], data: biasRaw },
    },
    {
      spec_version: GEOPLUGIN_SPEC_VERSION,
      compiler: bundleMeta?.compiler ?? 'GeoPlugin_ForwardWeightCompiler_WASM',
      selected_tau: String(selectedTau),
      host_dim: String(bundleMeta?.hostDim ?? dHost),
      host_checkpoint: bundleMeta?.hostCheckpoint ?? 'TESSERA_v2_browser_host_features',
      plugin_stack: bundleMeta?.pluginStack ?? 'custom_browser_plugin',
      feature_channel_names: JSON.stringify(featureChannelNames),
      projected_channel_indices: JSON.stringify(projectedChannelIndices),
      min_uniform_ref: String(minUniformRef),
      tile_centring_rel_tol: String(tileCentringRelTol),
      class_labels: JSON.stringify(fullModel.classes),
      classes_json: JSON.stringify(fullModel.classes),
      license: 'AGPL-3.0-or-later',
    },
  );

  const predict = (z: number[], s: number[]) => {
    let bestK = 0;
    let bestScore = -Infinity;
    for (let k = 0; k < K; k++) {
      let score = biasRaw[k];
      for (let d = 0; d < dHost; d++) score += wHostRaw[k * dHost + d] * z[d];
      for (let d = 0; d < dPlugin; d++) score += wPluginRaw[k * dPlugin + d] * s[d];
      if (score > bestScore) {
        bestScore = score;
        bestK = k;
      }
    }
    return fullModel.classes[bestK];
  };

  return {
    classes: fullModel.classes,
    dHost,
    dPlugin,
    selectedTau,
    hostOnlyMacroF1,
    compiledMacroF1: bestEntry.macroF1,
    cvByTau,
    wHostRaw,
    wPluginRaw,
    biasRaw,
    safetensorsBytes: safetensorsBuffer.byteLength,
    safetensorsBuffer,
    predict,
  };
}

/**
 * Self-contained browser inference directly from an exported `.safetensors` readout bundle:
 * reads `projected_channel_indices`, `min_uniform_ref`, `class_labels`, and raw weights from the
 * binary header so unprojected plugin features can be scored without external configuration.
 */
export function predictFromSafetensorsBuffer(
  buffer: ArrayBuffer,
  zRaw: number[][],
  sUnprojectedRaw: number[][],
  siteIds: string[],
  uniformMask?: number[],
): string[] {
  const { headerByteLen, header } = parseSafetensorsHeader(buffer);
  const dataBase = 8 + headerByteLen;
  const meta = (header.__metadata__ ?? {}) as Record<string, string>;

  const readF64Tensor = (name: string): { shape: number[]; data: Float64Array } => {
    const entry = header[name] as { dtype: string; shape: number[]; data_offsets: [number, number] } | undefined;
    if (!entry) throw new Error(`Missing tensor "${name}" in .safetensors bundle.`);
    const [start, end] = entry.data_offsets;
    const slice = buffer.slice(dataBase + start, dataBase + end);
    return { shape: entry.shape, data: new Float64Array(slice) };
  };

  const wHost = readF64Tensor('w_host_raw');
  const wPlugin = readF64Tensor('w_plugin_raw');
  const bias = readF64Tensor('bias_raw');
  const [K, dHost] = wHost.shape;
  const dPlugin = wPlugin.shape[1] ?? 0;

  const classLabels: string[] = meta.class_labels
    ? (JSON.parse(meta.class_labels) as string[])
    : meta.classes_json
      ? (JSON.parse(meta.classes_json) as string[])
      : Array.from({ length: K }, (_, i) => String(i));
  const projectedIndices: number[] = meta.projected_channel_indices
    ? (JSON.parse(meta.projected_channel_indices) as number[])
    : [];
  const minUniformRef = meta.min_uniform_ref ? Number.parseInt(meta.min_uniform_ref, 10) : 2;

  const sProc =
    projectedIndices.length > 0 && dPlugin > 0
      ? applyChannelIccProjector(
          sUnprojectedRaw,
          siteIds,
          uniformMask,
          SITE_ICC_SHORTCUT_THRESHOLD,
          projectedIndices,
          minUniformRef,
        ).projected
      : sUnprojectedRaw;

  const out: string[] = [];
  for (let i = 0; i < zRaw.length; i++) {
    let bestK = 0;
    let bestScore = -Infinity;
    for (let k = 0; k < K; k++) {
      let score = bias.data[k];
      for (let d = 0; d < dHost; d++) score += wHost.data[k * dHost + d] * zRaw[i][d];
      for (let d = 0; d < dPlugin; d++) score += wPlugin.data[k * dPlugin + d] * sProc[i][d];
      if (score > bestScore) {
        bestScore = score;
        bestK = k;
      }
    }
    out.push(classLabels[bestK]);
  }
  return out;
}

/** Instant TEE-style cosine similarity search across pixels (100% client-side). */
export function cosineSimilaritySearch(vectors: number[][], queryIdx: number): Float32Array {
  const N = vectors.length;
  const out = new Float32Array(N);
  if (N === 0 || queryIdx < 0 || queryIdx >= N) return out;
  const q = vectors[queryIdx];
  let qNorm = 0;
  for (let d = 0; d < q.length; d++) qNorm += q[d] * q[d];
  qNorm = Math.sqrt(qNorm) || 1.0;

  for (let i = 0; i < N; i++) {
    const v = vectors[i];
    let dot = 0;
    let vNorm = 0;
    for (let d = 0; d < q.length; d++) {
      dot += q[d] * v[d];
      vNorm += v[d] * v[d];
    }
    const denom = qNorm * (Math.sqrt(vNorm) || 1.0);
    out[i] = Math.max(-1, Math.min(1, dot / denom));
  }
  return out;
}

/** Deterministic seeded K-means clustering for instant habitat auto-labeling (matching TEE). */
export function seededKMeans(vectors: number[][], k = 4, seed = 42, maxIter = 25): number[] {
  const N = vectors.length;
  if (N === 0) return [];
  const D = vectors[0].length;
  const K = Math.max(2, Math.min(k, N));

  let s = seed >>> 0;
  const rand = () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const centroids: number[][] = [];
  const used = new Set<number>();
  while (centroids.length < K) {
    const idx = Math.floor(rand() * N);
    if (!used.has(idx)) {
      used.add(idx);
      centroids.push([...vectors[idx]]);
    }
  }

  const assign = new Array<number>(N).fill(0);
  for (let iter = 0; iter < maxIter; iter++) {
    let changed = false;
    for (let i = 0; i < N; i++) {
      let bestC = 0;
      let bestDist = Infinity;
      for (let c = 0; c < K; c++) {
        let dist = 0;
        for (let d = 0; d < D; d++) {
          const diff = vectors[i][d] - centroids[c][d];
          dist += diff * diff;
        }
        if (dist < bestDist) {
          bestDist = dist;
          bestC = c;
        }
      }
      if (assign[i] !== bestC) {
        assign[i] = bestC;
        changed = true;
      }
    }
    if (!changed) break;

    const sums = Array.from({ length: K }, () => new Array<number>(D).fill(0));
    const counts = new Array<number>(K).fill(0);
    for (let i = 0; i < N; i++) {
      const c = assign[i];
      counts[c] += 1;
      for (let d = 0; d < D; d++) sums[c][d] += vectors[i][d];
    }
    for (let c = 0; c < K; c++) {
      if (counts[c] > 0) {
        for (let d = 0; d < D; d++) centroids[c][d] = sums[c][d] / counts[c];
      }
    }
  }
  return assign;
}
