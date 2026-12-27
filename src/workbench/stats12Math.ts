// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Exact TypeScript implementation of `compute_nisar_summary_stats_12d`
 * matching `src/nisar_tessera/sidecar.py` (NISAR-TESSERA v0.4.0).
 *
 * Author: Amit Kumar <k.a.m.i.t@protonmail.com>
 */

export interface Stats12ChannelMeta {
  index: number;
  code: string;
  label: string;
  group: 'GCOV' | 'GUNW';
  plainMeaning: string;
}

export const NISAR_STATS_12D_CHANNELS: readonly Stats12ChannelMeta[] = [
  { index: 0, code: 'co_db_n_mean', label: 'Direct Bounce Mean (HHHH)', group: 'GCOV', plainMeaning: 'Average same-polarization radar return across passes (wet soil, trunks, water under canopy).' },
  { index: 1, code: 'co_db_n_std', label: 'Direct Bounce Swing (HHHH std)', group: 'GCOV', plainMeaning: 'Temporal spread of direct bounce across passes (soil wetting/drying or flood/drain cycles).' },
  { index: 2, code: 'cross_db_n_mean', label: 'Tangled-Branch Mean (HVHV)', group: 'GCOV', plainMeaning: 'Average cross-polarized bounce caused by stalks, leaves, and woody branches.' },
  { index: 3, code: 'cross_db_n_std', label: 'Canopy Change Swing (HVHV std)', group: 'GCOV', plainMeaning: 'Seasonal change in volume scattering; separates crops from permanent forests.' },
  { index: 4, code: 'rvi_l_mean', label: 'L-Band Vegetation Mean (RVI-L)', group: 'GCOV', plainMeaning: 'Mean Radar Vegetation Index 4*Cross/(Same+Cross), near 0 on bare/water and higher on vegetation.' },
  { index: 5, code: 'rvi_l_std', label: 'Vegetation Growth Swing (RVI-L std)', group: 'GCOV', plainMeaning: 'Temporal spread of vegetation index through monsoon cloud cover.' },
  { index: 6, code: 'rtc_n_mean', label: 'Hill-Slope Correction Mean (RTC)', group: 'GCOV', plainMeaning: 'Average radiometric terrain flattening factor separating steep hills from wet flat ground.' },
  { index: 7, code: 'split_db_n_mean', label: 'Sub-Band Shift Mean (Split-Band)', group: 'GCOV', plainMeaning: 'Difference between primary L-band frequency and 5 MHz secondary sub-band.' },
  { index: 8, code: 'coh_median', label: 'Typical 12-36d Stillness (Coh Med)', group: 'GUNW', plainMeaning: 'Median repeat-pass interferometric coherence (0-1); high on roads/dry bare soil, low on moving canopy/water.' },
  { index: 9, code: 'coh_iqr', label: 'Stillness Spread (Coh IQR)', group: 'GUNW', plainMeaning: 'Interquartile range (75th minus 25th percentile) of coherence; high when land switches state.' },
  { index: 10, code: 'coh_min', label: 'Sharpest Disturbance (Coh Min)', group: 'GUNW', plainMeaning: 'Minimum coherence across pairs; drops after ploughing, flooding, harvest, or clearing.' },
  { index: 11, code: 'coh_valid_frac', label: 'Usable Pair Share (Valid Frac)', group: 'GUNW', plainMeaning: 'Fraction of repeat-pass pairs with valid interferometric coherence.' },
] as const;

export interface Stats12TensorInput {
  /** Number of pixels N */
  numPixels: number;
  /** Number of temporal passes T */
  numPasses: number;
  /** Flattened float32 array of shape [N, T, 7]: [co_db_n, cross_db_n, rvi_l, pol_ratio_n, rtc_n, split_db_n, local_anom] */
  gcovSeq: Float32Array | number[];
  /** Flattened float32 array of shape [N, T, 3]: [doy, is_asc, valid_flag] */
  gcovMeta: Float32Array | number[];
  /** Flattened float32 array of shape [N, 4]: [coh_median, coh_iqr, coh_min, coh_valid_frac] */
  gunwFeat: Float32Array | number[];
}

function cleanFloat32(v: number): number {
  if (!Number.isFinite(v)) return 0.0;
  return Math.fround(v);
}

/**
 * Computes exact 12-D NISAR_Stats_12D feature tensor [N, 12] (flattened Float32Array).
 * Mirrors `compute_nisar_summary_stats_12d` in `src/nisar_tessera/sidecar.py`:
 *   - valid mask: `gcovMeta[n, t, 2] > 0.5` AND finite channel value
 *   - population std (ddof = 0) across valid temporal passes
 *   - NaN / +/-Inf replaced with 0.0
 */
export function computeNisarStats12D(input: Stats12TensorInput): Float32Array {
  const { numPixels: N, numPasses: T, gcovSeq, gcovMeta, gunwFeat } = input;
  if (gcovSeq.length !== N * T * 7) {
    throw new Error(`Expected gcovSeq length ${N * T * 7}, got ${gcovSeq.length}`);
  }
  if (gcovMeta.length !== N * T * 3) {
    throw new Error(`Expected gcovMeta length ${N * T * 3}, got ${gcovMeta.length}`);
  }
  if (gunwFeat.length !== N * 4) {
    throw new Error(`Expected gunwFeat length ${N * 4}, got ${gunwFeat.length}`);
  }

  const out = new Float32Array(N * 12);

  function meanStdForChannel(pixelIdx: number, channelIdx: number): [number, number] {
    const vals: number[] = [];
    const seqPixelBase = pixelIdx * T * 7;
    const metaPixelBase = pixelIdx * T * 3;
    for (let t = 0; t < T; t++) {
      const validFlag = gcovMeta[metaPixelBase + t * 3 + 2];
      if (!(validFlag > 0.5)) continue;
      const v = gcovSeq[seqPixelBase + t * 7 + channelIdx];
      if (!Number.isNaN(v)) {
        vals.push(v);
      }
    }
    const count = vals.length;
    if (count === 0) return [0.0, 0.0];

    let sum = 0.0;
    for (let i = 0; i < count; i++) {
      sum += vals[i];
    }
    const mean = sum / count;
    if (!Number.isFinite(mean)) return [0.0, 0.0];

    let sqSum = 0.0;
    for (let i = 0; i < count; i++) {
      const diff = vals[i] - mean;
      sqSum += diff * diff;
    }
    const std = Math.sqrt(sqSum / count);
    return [cleanFloat32(mean), cleanFloat32(std)];
  }

  for (let n = 0; n < N; n++) {
    const outBase = n * 12;
    const [coM, coS] = meanStdForChannel(n, 0);
    const [crM, crS] = meanStdForChannel(n, 1);
    const [rvM, rvS] = meanStdForChannel(n, 2);
    const [rtcM] = meanStdForChannel(n, 4);
    const [splM] = meanStdForChannel(n, 5);

    out[outBase + 0] = coM;
    out[outBase + 1] = coS;
    out[outBase + 2] = crM;
    out[outBase + 3] = crS;
    out[outBase + 4] = rvM;
    out[outBase + 5] = rvS;
    out[outBase + 6] = rtcM;
    out[outBase + 7] = splM;

    const gBase = n * 4;
    out[outBase + 8] = cleanFloat32(gunwFeat[gBase + 0]);
    out[outBase + 9] = cleanFloat32(gunwFeat[gBase + 1]);
    out[outBase + 10] = cleanFloat32(gunwFeat[gBase + 2]);
    out[outBase + 11] = cleanFloat32(gunwFeat[gBase + 3]);
  }

  return out;
}

export interface RawPassObservation {
  pixelId: string;
  lon?: number;
  lat?: number;
  /** Co-pol backscatter in dB (e.g. -12.4) */
  hhhhDb: number;
  /** Cross-pol backscatter in dB (e.g. -19.2) */
  hvhvDb: number;
  /** Optional RTC normalization factor */
  rtcN?: number;
  /** Optional split-band difference (dB) */
  splitDb?: number;
  /** Optional repeat-pass coherence (0..1) */
  coherence?: number;
  /** Optional valid flag (default 1) */
  valid?: number;
}

export interface PixelStats12Summary {
  pixelId: string;
  lon?: number;
  lat?: number;
  passCount: number;
  features: Float32Array; // length 12
}

function quantileSorted(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0.0;
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  const frac = pos - lo;
  return sorted[lo] * (1 - frac) + sorted[hi] * frac;
}

/**
 * Convenience aggregator for users dropping plain multi-pass CSV tables (`pixel_id, hhhh_db, hvhv_db, ...`).
 * Computes normalized GCOV channels (`co_db_n`, `cross_db_n`, `rvi_l`, `rtc_n`, `split_db_n`) and
 * GUNW coherence summary statistics (`median`, `iqr`, `min`, `valid_frac`), then invokes `computeNisarStats12D`.
 */
export function computeStats12FromPassRecords(records: RawPassObservation[]): PixelStats12Summary[] {
  const byPixel = new Map<string, RawPassObservation[]>();
  for (const r of records) {
    const arr = byPixel.get(r.pixelId) ?? [];
    arr.push(r);
    byPixel.set(r.pixelId, arr);
  }

  const pixelIds = Array.from(byPixel.keys());
  const N = pixelIds.length;
  if (N === 0) return [];
  const T = Math.max(...Array.from(byPixel.values(), (arr) => arr.length));

  const gcovSeq = new Float32Array(N * T * 7);
  const gcovMeta = new Float32Array(N * T * 3);
  const gunwFeat = new Float32Array(N * 4);

  pixelIds.forEach((pid, n) => {
    const obsList = byPixel.get(pid)!;
    const validCoh: number[] = [];
    let totalCohPairs = 0;

    obsList.forEach((obs, t) => {
      const isValid = obs.valid === undefined ? 1.0 : obs.valid;
      const metaBase = (n * T + t) * 3;
      gcovMeta[metaBase + 0] = t * 12;
      gcovMeta[metaBase + 1] = 1.0;
      gcovMeta[metaBase + 2] = isValid;

      const coLin = Math.pow(10, obs.hhhhDb / 10);
      const crLin = Math.pow(10, obs.hvhvDb / 10);
      const rvi = Math.max(0, Math.min(1, (4 * crLin) / Math.max(coLin + crLin, 1e-9)));
      const coDbN = (obs.hhhhDb + 15.0) / 10.0;
      const crDbN = (obs.hvhvDb + 22.0) / 10.0;
      const polRatioN = (obs.hvhvDb - obs.hhhhDb + 7.0) / 5.0;
      const rtcN = obs.rtcN ?? 0.0;
      const splitDbN = (obs.splitDb ?? 0.0) / 5.0;

      const seqBase = (n * T + t) * 7;
      gcovSeq[seqBase + 0] = coDbN;
      gcovSeq[seqBase + 1] = crDbN;
      gcovSeq[seqBase + 2] = rvi;
      gcovSeq[seqBase + 3] = polRatioN;
      gcovSeq[seqBase + 4] = rtcN;
      gcovSeq[seqBase + 5] = splitDbN;
      gcovSeq[seqBase + 6] = 0.0;

      if (obs.coherence !== undefined) {
        totalCohPairs += 1;
        if (Number.isFinite(obs.coherence) && obs.coherence >= 0 && obs.coherence <= 1) {
          validCoh.push(obs.coherence);
        }
      }
    });

    validCoh.sort((a, b) => a - b);
    const gBase = n * 4;
    if (validCoh.length > 0) {
      gunwFeat[gBase + 0] = quantileSorted(validCoh, 0.5);
      gunwFeat[gBase + 1] = quantileSorted(validCoh, 0.75) - quantileSorted(validCoh, 0.25);
      gunwFeat[gBase + 2] = validCoh[0];
      gunwFeat[gBase + 3] = validCoh.length / Math.max(totalCohPairs, 1);
    } else {
      gunwFeat[gBase + 0] = 0.0;
      gunwFeat[gBase + 1] = 0.0;
      gunwFeat[gBase + 2] = 0.0;
      gunwFeat[gBase + 3] = 0.0;
    }
  });

  const flat = computeNisarStats12D({
    numPixels: N,
    numPasses: T,
    gcovSeq,
    gcovMeta,
    gunwFeat,
  });

  return pixelIds.map((pid, n) => {
    const first = byPixel.get(pid)![0];
    return {
      pixelId: pid,
      lon: first.lon,
      lat: first.lat,
      passCount: byPixel.get(pid)!.length,
      features: flat.slice(n * 12, (n + 1) * 12),
    };
  });
}
