// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Local-First Browser Linear Probes (Zero Server Upload):
 *  - Standardized Ridge Regression with leak-free K-fold / LOO cross-validation (RMSE, R^2)
 *  - Standardized L2 Multi-Class Softmax Logistic Regression with leak-free CV (Accuracy, Macro-F1)
 *  - Bundled 1-click realistic demo datasets for immediate no-code exploration
 *
 * Author: Amit Kumar <k.a.m.i.t@protonmail.com>
 */

import { computeNisarStats12D } from './stats12Math';

export interface RidgeModel {
  means: number[];
  stds: number[];
  intercept: number;
  weights: number[];
  alpha: number;
  cvRmse: number;
  cvR2: number;
  cvPredictions: number[];
  cvFolds: number;
  predict: (x: number[]) => number;
}

export interface LogisticModel {
  classes: string[];
  means: number[];
  stds: number[];
  weights: number[][]; // [K][D]
  biases: number[]; // [K]
  alpha: number;
  cvAccuracy: number;
  cvMacroF1: number;
  cvPredictions: string[];
  cvFolds: number;
  predict: (x: number[]) => { label: string; probabilities: Record<string, number> };
}

function solveLinearSystem(AInput: number[][], bInput: number[]): number[] {
  const n = bInput.length;
  const A = AInput.map((row) => [...row]);
  const b = [...bInput];

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxAbs = Math.abs(A[col][col]);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(A[r][col]);
      if (v > maxAbs) {
        maxAbs = v;
        pivotRow = r;
      }
    }
    if (pivotRow !== col) {
      [A[col], A[pivotRow]] = [A[pivotRow], A[col]];
      [b[col], b[pivotRow]] = [b[pivotRow], b[col]];
    }
    const diag = Math.abs(A[col][col]) < 1e-12 ? 1e-12 : A[col][col];
    for (let r = col + 1; r < n; r++) {
      const factor = A[r][col] / diag;
      if (factor === 0) continue;
      for (let c = col; c < n; c++) {
        A[r][c] -= factor * A[col][c];
      }
      b[r] -= factor * b[col];
    }
  }

  const x = new Array<number>(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = b[r];
    for (let c = r + 1; c < n; c++) sum -= A[r][c] * x[c];
    const diag = Math.abs(A[r][r]) < 1e-12 ? 1e-12 : A[r][r];
    x[r] = sum / diag;
  }
  return x;
}

function standardizeFit(X: number[][]): { means: number[]; stds: number[]; Z: number[][] } {
  const N = X.length;
  const D = X[0].length;
  const means = new Array<number>(D).fill(0);
  const stds = new Array<number>(D).fill(1);

  for (let d = 0; d < D; d++) {
    let s = 0;
    for (let i = 0; i < N; i++) s += X[i][d];
    means[d] = s / N;
    let sq = 0;
    for (let i = 0; i < N; i++) {
      const diff = X[i][d] - means[d];
      sq += diff * diff;
    }
    const sd = Math.sqrt(sq / N);
    stds[d] = sd > 1e-8 ? sd : 1.0;
  }

  const Z = X.map((row) => row.map((v, d) => (v - means[d]) / stds[d]));
  return { means, stds, Z };
}

function fitRidgeRaw(X: number[][], y: number[], alpha: number) {
  const { means, stds, Z } = standardizeFit(X);
  const N = Z.length;
  const D = Z[0].length;
  const P = D + 1;

  // Normal equations for [1, z_0, ..., z_{D-1}]
  const XtX: number[][] = Array.from({ length: P }, () => new Array<number>(P).fill(0));
  const Xty = new Array<number>(P).fill(0);

  for (let i = 0; i < N; i++) {
    const row = [1.0, ...Z[i]];
    const yi = y[i];
    for (let r = 0; r < P; r++) {
      Xty[r] += row[r] * yi;
      for (let c = r; c < P; c++) {
        XtX[r][c] += row[r] * row[c];
      }
    }
  }
  for (let r = 0; r < P; r++) {
    for (let c = 0; c < r; c++) XtX[r][c] = XtX[c][r];
    if (r > 0) XtX[r][r] += alpha;
  }

  const beta = solveLinearSystem(XtX, Xty);
  const intercept = beta[0];
  const weights = beta.slice(1);

  const predict = (x: number[]) => {
    let sum = intercept;
    for (let d = 0; d < D; d++) {
      sum += ((x[d] - means[d]) / stds[d]) * weights[d];
    }
    return sum;
  };
  return { means, stds, intercept, weights, predict };
}

/** Fit standardized Ridge Regression with leak-free cross-validation (LOO if N <= 24, else 5-fold). */
export function fitRidgeProbe(X: number[][], y: number[], alpha = 1.0): RidgeModel {
  const N = X.length;
  if (N < 3) throw new Error('Ridge probe requires at least 3 labeled rows');

  const folds = N <= 24 ? N : 5;
  const cvPredictions = new Array<number>(N).fill(0);

  for (let f = 0; f < folds; f++) {
    const trX: number[][] = [];
    const trY: number[] = [];
    const teIdx: number[] = [];
    for (let i = 0; i < N; i++) {
      if (i % folds === f) teIdx.push(i);
      else {
        trX.push(X[i]);
        trY.push(y[i]);
      }
    }
    const sub = fitRidgeRaw(trX, trY, alpha);
    for (const idx of teIdx) {
      cvPredictions[idx] = sub.predict(X[idx]);
    }
  }

  let mse = 0;
  let yMean = 0;
  for (let i = 0; i < N; i++) yMean += y[i];
  yMean /= N;

  let ssTot = 0;
  for (let i = 0; i < N; i++) {
    const err = cvPredictions[i] - y[i];
    mse += err * err;
    const dy = y[i] - yMean;
    ssTot += dy * dy;
  }
  const cvRmse = Math.sqrt(mse / N);
  const cvR2 = ssTot > 1e-12 ? 1 - mse / ssTot : 0.0;

  const full = fitRidgeRaw(X, y, alpha);
  return {
    means: full.means,
    stds: full.stds,
    intercept: full.intercept,
    weights: full.weights,
    alpha,
    cvRmse,
    cvR2,
    cvPredictions,
    cvFolds: folds,
    predict: full.predict,
  };
}

function fitLogisticRaw(
  X: number[][],
  yIdx: number[],
  classes: string[],
  alpha: number,
  maxIter: number,
) {
  const { means, stds, Z } = standardizeFit(X);
  const N = Z.length;
  const D = Z[0].length;
  const K = classes.length;

  const W: number[][] = Array.from({ length: K }, () => new Array<number>(D).fill(0));
  const b = new Array<number>(K).fill(0);

  const lr = 0.25;
  const reg = alpha / Math.max(N, 1);

  for (let iter = 0; iter < maxIter; iter++) {
    const gW: number[][] = Array.from({ length: K }, () => new Array<number>(D).fill(0));
    const gb = new Array<number>(K).fill(0);

    for (let i = 0; i < N; i++) {
      const zi = Z[i];
      const logits = new Array<number>(K);
      let maxLogit = -Infinity;
      for (let k = 0; k < K; k++) {
        let s = b[k];
        const wk = W[k];
        for (let d = 0; d < D; d++) s += wk[d] * zi[d];
        logits[k] = s;
        if (s > maxLogit) maxLogit = s;
      }
      let expSum = 0;
      const probs = new Array<number>(K);
      for (let k = 0; k < K; k++) {
        probs[k] = Math.exp(logits[k] - maxLogit);
        expSum += probs[k];
      }
      for (let k = 0; k < K; k++) {
        const diff = probs[k] / expSum - (yIdx[i] === k ? 1 : 0);
        gb[k] += diff;
        const gwk = gW[k];
        for (let d = 0; d < D; d++) gwk[d] += diff * zi[d];
      }
    }

    const step = lr / (1 + 0.005 * iter);
    for (let k = 0; k < K; k++) {
      b[k] -= step * (gb[k] / N);
      for (let d = 0; d < D; d++) {
        W[k][d] -= step * (gW[k][d] / N + reg * W[k][d]);
      }
    }
  }

  const predict = (x: number[]) => {
    const logits = new Array<number>(K);
    let maxLogit = -Infinity;
    for (let k = 0; k < K; k++) {
      let s = b[k];
      for (let d = 0; d < D; d++) s += W[k][d] * ((x[d] - means[d]) / stds[d]);
      logits[k] = s;
      if (s > maxLogit) maxLogit = s;
    }
    let expSum = 0;
    const probs = new Array<number>(K);
    for (let k = 0; k < K; k++) {
      probs[k] = Math.exp(logits[k] - maxLogit);
      expSum += probs[k];
    }
    let bestK = 0;
    const probabilities: Record<string, number> = {};
    for (let k = 0; k < K; k++) {
      const p = probs[k] / expSum;
      probabilities[classes[k]] = p;
      if (p > probs[bestK] / expSum) bestK = k;
    }
    return { label: classes[bestK], probabilities };
  };

  return { means, stds, weights: W, biases: b, predict };
}

export function computeMacroF1(yTrue: string[], yPred: string[], classes: string[]): number {
  let sumF1 = 0;
  for (const cls of classes) {
    let tp = 0;
    let fp = 0;
    let fn = 0;
    for (let i = 0; i < yTrue.length; i++) {
      if (yTrue[i] === cls && yPred[i] === cls) tp++;
      else if (yTrue[i] !== cls && yPred[i] === cls) fp++;
      else if (yTrue[i] === cls && yPred[i] !== cls) fn++;
    }
    const denom = 2 * tp + fp + fn;
    sumF1 += denom > 0 ? (2 * tp) / denom : 0;
  }
  return sumF1 / Math.max(classes.length, 1);
}

/** Fit standardized multi-class L2 Logistic Regression with leak-free CV (Macro-F1 & Accuracy). */
export function fitLogisticProbe(
  X: number[][],
  labels: string[],
  alpha = 1.0,
  maxIter = 240,
): LogisticModel {
  const N = X.length;
  const classes = Array.from(new Set(labels)).sort();
  if (N < 4 || classes.length < 2) {
    throw new Error('Logistic probe requires at least 4 samples and 2 distinct classes');
  }
  const classToIdx = new Map(classes.map((c, idx) => [c, idx]));
  const yIdx = labels.map((c) => classToIdx.get(c)!);

  const folds = N <= 24 ? N : 5;
  const cvPredictions = new Array<string>(N).fill(classes[0]);

  for (let f = 0; f < folds; f++) {
    const trX: number[][] = [];
    const trY: number[] = [];
    const teIdx: number[] = [];
    for (let i = 0; i < N; i++) {
      if (i % folds === f) teIdx.push(i);
      else {
        trX.push(X[i]);
        trY.push(yIdx[i]);
      }
    }
    const sub = fitLogisticRaw(trX, trY, classes, alpha, maxIter);
    for (const idx of teIdx) {
      cvPredictions[idx] = sub.predict(X[idx]).label;
    }
  }

  let correct = 0;
  for (let i = 0; i < N; i++) {
    if (cvPredictions[i] === labels[i]) correct++;
  }
  const cvAccuracy = correct / N;
  const cvMacroF1 = computeMacroF1(labels, cvPredictions, classes);

  const full = fitLogisticRaw(X, yIdx, classes, alpha, maxIter);
  return {
    classes,
    means: full.means,
    stds: full.stds,
    weights: full.weights,
    biases: full.biases,
    alpha,
    cvAccuracy,
    cvMacroF1,
    cvPredictions,
    cvFolds: folds,
    predict: full.predict,
  };
}

export interface SoilDemoDataset {
  title: string;
  description: string;
  stations: {
    id: string;
    region: string;
    lon: number;
    lat: number;
    observedVwc: number;
    features12: number[];
  }[];
}

/** Deterministic 1-click Soil Moisture demo modeled on 5 cm buried probe physics (24 observations). */
export function getSoilMoistureDemo(): SoilDemoDataset {
  const templates = [
    { id: 'ST-01', region: 'Arid Rajasthan', lon: 71.18, lat: 26.91, vwc: 0.082 },
    { id: 'ST-02', region: 'Kutch Dryland', lon: 69.67, lat: 23.24, vwc: 0.105 },
    { id: 'ST-03', region: 'Marathwada Uplands', lon: 75.88, lat: 19.87, vwc: 0.141 },
    { id: 'ST-04', region: 'Bundelkhand Loam', lon: 78.56, lat: 25.44, vwc: 0.168 },
    { id: 'ST-05', region: 'Deccan Black Soil', lon: 77.21, lat: 17.39, vwc: 0.194 },
    { id: 'ST-06', region: 'Malwa Plateau', lon: 75.85, lat: 22.71, vwc: 0.219 },
    { id: 'ST-07', region: 'Punjab Canal Belt', lon: 75.85, lat: 30.90, vwc: 0.264 },
    { id: 'ST-08', region: 'Haryana Irrigated', lon: 76.96, lat: 29.68, vwc: 0.289 },
    { id: 'ST-09', region: 'Central UP Alluvium', lon: 80.94, lat: 26.85, vwc: 0.312 },
    { id: 'ST-10', region: 'Bihar Monsoon Plain', lon: 85.13, lat: 25.59, vwc: 0.348 },
    { id: 'ST-11', region: 'Odisha Coastal Paddy', lon: 85.82, lat: 20.29, vwc: 0.382 },
    { id: 'ST-12', region: 'Assam Brahmaputra', lon: 91.73, lat: 26.14, vwc: 0.415 },
  ];

  const stations: SoilDemoDataset['stations'] = [];
  for (let rep = 0; rep < 2; rep++) {
    templates.forEach((tpl, i) => {
      const shift = rep === 0 ? -0.015 : 0.022;
      const vwc = Math.max(0.05, Math.min(0.45, tpl.vwc + shift));
      const noise = Math.sin((i + 1) * 3.7 + rep * 1.9) * 0.04;
      const coM = -0.38 + 1.85 * vwc + noise;
      const coS = 0.08 + 0.55 * vwc + Math.abs(noise) * 0.4;
      const crM = -0.25 + 0.95 * vwc - noise * 0.5;
      const crS = 0.06 + 0.32 * vwc;
      const rviM = 0.22 + 0.65 * vwc;
      const rviS = 0.04 + 0.14 * vwc;
      const rtcM = 0.02 * Math.cos(i);
      const splM = 0.01 * Math.sin(i);
      const cohMed = Math.max(0.15, 0.82 - 1.15 * vwc + noise * 0.3);
      const cohIqr = 0.07 + 0.42 * vwc;
      const cohMin = Math.max(0.08, cohMed - cohIqr * 1.1);
      const validFrac = 0.96 - 0.18 * vwc;

      stations.push({
        id: `${tpl.id}-${rep === 0 ? 'DryPass' : 'WetPass'}`,
        region: tpl.region,
        lon: Number((tpl.lon + rep * 0.012).toFixed(4)),
        lat: Number((tpl.lat + rep * 0.008).toFixed(4)),
        observedVwc: Number(vwc.toFixed(4)),
        features12: [coM, coS, crM, crS, rviM, rviS, rtcM, splM, cohMed, cohIqr, cohMin, validFrac].map((x) =>
          Number(x.toFixed(4)),
        ),
      });
    });
  }

  return {
    title: 'Multi-Region 5 cm Topsoil Moisture Demo (24 Passes)',
    description:
      'Synthetic calibration table illustrating how the 12 deterministic NISAR_Stats_12D channels predict 5 cm volumetric water content (m3/m3) using a local Ridge probe in your browser.',
    stations,
  };
}

export interface VillageGridDemo {
  title: string;
  width: number;
  height: number;
  bbox: [number, number, number, number];
  stats12Flat: Float32Array; // width * height * 12
  bands: Float32Array[]; // 12 bands of length width * height
  trueLabels: string[];
  trainIndices: number[];
}

/**
 * Generates a realistic 24x24 (240 m x 240 m at 10 m) village farmland mosaic by running the
 * exact `computeNisarStats12D` formula over 6 simulated monsoon radar passes.
 */
export function getVillageMonsoonGridDemo(): VillageGridDemo {
  const width = 24;
  const height = 24;
  const N = width * height;
  const T = 6;
  const gcovSeq = new Float32Array(N * T * 7);
  const gcovMeta = new Float32Array(N * T * 3);
  const gunwFeat = new Float32Array(N * 4);
  const trueLabels: string[] = new Array(N);
  const trainIndices: number[] = [];

  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      const idx = r * width + c;
      let cls = 'Dry Upland';
      let baseCo = -0.25;
      let swingCo = 0.08;
      let baseCr = -0.35;
      let baseRvi = 0.25;
      let cohMed = 0.76;
      let cohIqr = 0.08;
      let cohMin = 0.62;

      if (r >= 2 && r < 11 && c >= 2 && c < 11) {
        cls = 'Flooded Paddy';
        baseCo = 0.42;
        swingCo = 0.34;
        baseCr = 0.05;
        baseRvi = 0.56;
        cohMed = 0.24;
        cohIqr = 0.28;
        cohMin = 0.11;
      } else if (r >= 13 && r < 22 && c >= 2 && c < 12) {
        cls = 'Orchard / Trees';
        baseCo = 0.16;
        swingCo = 0.07;
        baseCr = 0.46;
        baseRvi = 0.82;
        cohMed = 0.34;
        cohIqr = 0.11;
        cohMin = 0.22;
      } else if (r >= 2 && r < 8 && c >= 15 && c < 22) {
        cls = 'Village Pond';
        baseCo = -0.78;
        swingCo = 0.12;
        baseCr = -0.82;
        baseRvi = 0.09;
        cohMed = 0.14;
        cohIqr = 0.06;
        cohMin = 0.07;
      }

      trueLabels[idx] = cls;
      if ((r % 4 === 1 && c % 4 === 1) || (r === 4 && c === 18) || (r === 16 && c === 6)) {
        trainIndices.push(idx);
      }

      for (let t = 0; t < T; t++) {
        const j = Math.sin(idx * 0.73 + t * 1.91) * 0.06;
        const season = Math.sin((t / (T - 1)) * Math.PI);
        const sBase = (idx * T + t) * 7;
        gcovSeq[sBase + 0] = baseCo + swingCo * season + j;
        gcovSeq[sBase + 1] = baseCr + 0.12 * season + j * 0.6;
        gcovSeq[sBase + 2] = Math.max(0.02, Math.min(0.98, baseRvi + 0.09 * season + j * 0.3));
        gcovSeq[sBase + 3] = baseCr - baseCo;
        gcovSeq[sBase + 4] = 0.02 * Math.cos((r + c) / 8);
        gcovSeq[sBase + 5] = 0.015 * Math.sin((r - c) / 6);
        gcovSeq[sBase + 6] = j;

        const mBase = (idx * T + t) * 3;
        gcovMeta[mBase + 0] = 160 + t * 12;
        gcovMeta[mBase + 1] = 1.0;
        gcovMeta[mBase + 2] = 1.0;
      }

      const gBase = idx * 4;
      const gj = Math.cos(idx * 1.17) * 0.03;
      gunwFeat[gBase + 0] = Math.max(0.05, Math.min(0.95, cohMed + gj));
      gunwFeat[gBase + 1] = Math.max(0.02, cohIqr + Math.abs(gj) * 0.5);
      gunwFeat[gBase + 2] = Math.max(0.03, cohMin + gj * 0.4);
      gunwFeat[gBase + 3] = cls === 'Village Pond' ? 0.55 : 0.94;
    }
  }

  const stats12Flat = computeNisarStats12D({
    numPixels: N,
    numPasses: T,
    gcovSeq,
    gcovMeta,
    gunwFeat,
  });

  const bands: Float32Array[] = Array.from({ length: 12 }, () => new Float32Array(N));
  for (let i = 0; i < N; i++) {
    for (let b = 0; b < 12; b++) {
      bands[b][i] = stats12Flat[i * 12 + b];
    }
  }

  return {
    title: '10 m Monsoon Village Patchwork Demo (24x24 pixels = 240 m x 240 m)',
    width,
    height,
    bbox: [85.81, 20.28, 85.8124, 20.2824],
    stats12Flat,
    bands,
    trueLabels,
    trainIndices,
  };
}
