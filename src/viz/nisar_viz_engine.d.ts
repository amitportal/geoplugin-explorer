// SPDX-License-Identifier: AGPL-3.0-or-later
export interface CloudCanopyState {
  cloudCover: number;
  canopyDensity: number;
  soilMoisture: number;
}

export interface TileStack3DState {
  autoSpin?: boolean;
  explode?: number;
  showLband?: boolean;
  showTerrain?: boolean;
  showThermal?: boolean;
  showTraffic?: boolean;
  iccProjected?: boolean;
  monsoonCloud?: boolean;
}

export interface Embedding3DPoint {
  base: [number, number, number];
  fused: [number, number, number];
  label: string;
  color?: string;
  dimmed?: boolean;
}

export interface EmbeddingMorph3DState {
  points: Embedding3DPoint[];
  morph: number;
  autoSpin?: boolean;
  regimeLabel?: string;
  footerNote?: string;
}

export function createCloudCanopySim(
  canvas: HTMLCanvasElement,
  getState: () => CloudCanopyState,
): () => void;

export function drawVillageGridCanvas(
  canvas: HTMLCanvasElement,
  show10m: boolean,
  soilBoost?: number,
): { avg: number; cells: number };

export function drawTwelvePassTimeline(
  canvas: HTMLCanvasElement,
  eventDay?: number,
): { meanHhhhDb: number; medianCoh: number; minCoh: number };

export function create3DTileBoundaryStackSim(
  canvas: HTMLCanvasElement,
  getState: () => TileStack3DState,
): () => void;

export function create3DEmbeddingMorphSim(
  canvas: HTMLCanvasElement,
  getState: () => EmbeddingMorph3DState,
): () => void;
