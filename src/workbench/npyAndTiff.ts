// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Client-side Geospatial & Array I/O:
 *  - NumPy `.npy` reader (`int8`, `uint8`, `float16`, `float32`, `float64`) + GeoTessera dequantizer
 *  - Multi-band GeoTIFF reader (via `geotiff`)
 *  - Standards-compliant uncompressed float32 multi-band GeoTIFF writer for direct QGIS export
 *  - Plain CSV and GeoJSON point exporters
 *
 * Author: Amit Kumar <k.a.m.i.t@protonmail.com>
 */

import { fromArrayBuffer } from 'geotiff';

export interface ParsedNpy {
  dtype: string;
  shape: number[];
  fortranOrder: boolean;
  data: Float32Array;
}

/** Decode IEEE-754 binary16 (float16) bit pattern to JavaScript number. */
export function float16ToFloat32(bits: number): number {
  const sign = (bits & 0x8000) !== 0 ? -1 : 1;
  const exp = (bits >>> 10) & 0x1f;
  const frac = bits & 0x03ff;

  if (exp === 0) {
    if (frac === 0) return sign * 0;
    return sign * Math.pow(2, -14) * (frac / 1024);
  }
  if (exp === 0x1f) {
    return frac === 0 ? sign * Infinity : NaN;
  }
  return sign * Math.pow(2, exp - 15) * (1 + frac / 1024);
}

/** Parse a NumPy `.npy` v1.0 / v2.0 ArrayBuffer into float32 data + shape metadata. */
export function parseNpy(buffer: ArrayBuffer): ParsedNpy {
  const bytes = new Uint8Array(buffer);
  if (
    bytes.length < 10 ||
    bytes[0] !== 0x93 ||
    bytes[1] !== 0x4e ||
    bytes[2] !== 0x55 ||
    bytes[3] !== 0x4d ||
    bytes[4] !== 0x50 ||
    bytes[5] !== 0x59
  ) {
    throw new Error('Invalid .npy file: missing NUMPY magic header');
  }

  const major = bytes[6];
  const dv = new DataView(buffer);
  let headerLen = 0;
  let dataOffset = 0;
  if (major === 1) {
    headerLen = dv.getUint16(8, true);
    dataOffset = 10 + headerLen;
  } else if (major === 2 || major === 3) {
    headerLen = dv.getUint32(8, true);
    dataOffset = 12 + headerLen;
  } else {
    throw new Error(`Unsupported .npy format major version: ${major}`);
  }

  const headerText = new TextDecoder('ascii').decode(bytes.subarray(dataOffset - headerLen, dataOffset));
  const descrMatch = headerText.match(/'descr'\s*:\s*'([^']+)'/);
  const fortranMatch = headerText.match(/'fortran_order'\s*:\s*(True|False)/);
  const shapeMatch = headerText.match(/'shape'\s*:\s*\(([^)]*)\)/);

  if (!descrMatch || !shapeMatch) {
    throw new Error(`Unable to parse .npy header: ${headerText}`);
  }

  const dtype = descrMatch[1];
  const fortranOrder = fortranMatch ? fortranMatch[1] === 'True' : false;
  const shape = shapeMatch[1]
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s) => Number.parseInt(s, 10));

  const count = shape.reduce((acc, dim) => acc * dim, 1);
  const out = new Float32Array(count);

  if (dtype === '|i1' || dtype === 'i1') {
    const src = new Int8Array(buffer, dataOffset, count);
    for (let i = 0; i < count; i++) out[i] = src[i];
  } else if (dtype === '|u1' || dtype === 'u1') {
    const src = new Uint8Array(buffer, dataOffset, count);
    for (let i = 0; i < count; i++) out[i] = src[i];
  } else if (dtype === '<f2') {
    const view = new DataView(buffer, dataOffset, count * 2);
    for (let i = 0; i < count; i++) {
      out[i] = Math.fround(float16ToFloat32(view.getUint16(i * 2, true)));
    }
  } else if (dtype === '<f4') {
    const view = new DataView(buffer, dataOffset, count * 4);
    for (let i = 0; i < count; i++) out[i] = view.getFloat32(i * 4, true);
  } else if (dtype === '<f8') {
    const view = new DataView(buffer, dataOffset, count * 8);
    for (let i = 0; i < count; i++) out[i] = Math.fround(view.getFloat64(i * 8, true));
  } else if (dtype === '<i4') {
    const view = new DataView(buffer, dataOffset, count * 4);
    for (let i = 0; i < count; i++) out[i] = view.getInt32(i * 4, true);
  } else {
    throw new Error(`Unsupported .npy dtype: ${dtype}`);
  }

  return { dtype, shape, fortranOrder, data: out };
}

/**
 * Dequantize GeoTessera `int8` embeddings (`(H, W, D)` or `(N, D)`) with per-pixel scales (`(H, W)` or `(N,)`).
 * Formula: `emb[i, d] = int8_val[i, d] * scale[i]`.
 */
export function dequantizeGeoTesseraNpy(
  gridBuf: ArrayBuffer,
  scalesBuf: ArrayBuffer,
): { shape: number[]; numPixels: number; dims: number; embeddings: Float32Array } {
  const grid = parseNpy(gridBuf);
  const scales = parseNpy(scalesBuf);

  if (grid.shape.length < 2) {
    throw new Error(`Expected GeoTessera embedding array of rank >= 2, got shape (${grid.shape.join(', ')})`);
  }
  const dims = grid.shape[grid.shape.length - 1];
  const numPixels = grid.data.length / dims;
  if (scales.data.length !== numPixels) {
    throw new Error(
      `GeoTessera scales length (${scales.data.length}) does not match pixel count (${numPixels})`,
    );
  }

  const embeddings = new Float32Array(numPixels * dims);
  for (let i = 0; i < numPixels; i++) {
    const s = scales.data[i];
    const base = i * dims;
    for (let d = 0; d < dims; d++) {
      embeddings[base + d] = Math.fround(grid.data[base + d] * s);
    }
  }
  return { shape: grid.shape, numPixels, dims, embeddings };
}

export interface LoadedGeoTiff {
  width: number;
  height: number;
  bandCount: number;
  bbox: [number, number, number, number];
  bands: Float32Array[];
}

/** Read a multi-band GeoTIFF locally in-browser using `geotiff`. */
export async function readGeoTiffBuffer(buffer: ArrayBuffer): Promise<LoadedGeoTiff> {
  const tiff = await fromArrayBuffer(buffer);
  const image = await tiff.getImage();
  const width = image.getWidth();
  const height = image.getHeight();
  const bandCount = image.getSamplesPerPixel();

  let bbox: [number, number, number, number] = [0, 0, width, height];
  try {
    const b = image.getBoundingBox();
    if (b && b.length === 4 && b.every((v) => Number.isFinite(v))) {
      bbox = [b[0], b[1], b[2], b[3]];
    }
  } catch {
    // Non-georeferenced TIFF fallback
  }

  const rawRasters = await image.readRasters({ interleave: false });
  const bands: Float32Array[] = [];
  for (let b = 0; b < bandCount; b++) {
    const src = (rawRasters as unknown as ArrayLike<number>[])[b];
    const f32 = new Float32Array(width * height);
    for (let i = 0; i < f32.length; i++) {
      f32[i] = Number.isFinite(src[i]) ? Math.fround(src[i]) : 0.0;
    }
    bands.push(f32);
  }
  return { width, height, bandCount, bbox, bands };
}

export interface Float32GeoTiffSpec {
  width: number;
  height: number;
  /** Array of B Float32Arrays, each of length width * height (row-major top-to-bottom). */
  bands: Float32Array[];
  /** Geographic WGS84 EPSG:4326 bounding box [minLon, minLat, maxLon, maxLat]. */
  bbox: [number, number, number, number];
}

/**
 * Write a standards-compliant uncompressed little-endian Classic GeoTIFF (float32, geographic WGS84 EPSG:4326)
 * for quick browser preview export to QGIS, GDAL, or GeoLibre.
 * Note: For strict 10 m projected UTM GeoTIFF/COG production exports, use `geoplugin.spec.export_geoplugin_geotiff`
 * or `nisar_tessera.cli export-cog` in Python.
 */
export function writeFloat32GeoTiff(spec: Float32GeoTiffSpec): ArrayBuffer {
  const { width, height, bands, bbox } = spec;
  const B = bands.length;
  if (B < 1) throw new Error('GeoTIFF requires at least 1 band');
  for (let b = 0; b < B; b++) {
    if (bands[b].length !== width * height) {
      throw new Error(`Band ${b} length ${bands[b].length} != ${width * height}`);
    }
  }

  const [minLon, minLat, maxLon, maxLat] = bbox;
  const scaleX = (maxLon - minLon) / Math.max(width, 1);
  const scaleY = (maxLat - minLat) / Math.max(height, 1);

  const pixelByteLength = width * height * B * 4;

  // Build extra data arrays for tags whose payload > 4 bytes
  const needsBitsExtra = B > 2;
  const bitsBytes = needsBitsExtra ? B * 2 : 0;
  const needsSampleFmtExtra = B > 2;
  const sampleFmtBytes = needsSampleFmtExtra ? B * 2 : 0;

  const pixelScaleDoubles = [scaleX, scaleY, 0.0]; // 3 * 8 = 24 bytes
  const tiepointDoubles = [0.0, 0.0, 0.0, minLon, maxLat, 0.0]; // 6 * 8 = 48 bytes
  // GeoTIFF v1.1, 3 keys: ModelType=Geographic(2), RasterType=PixelIsArea(1), GeographicType=WGS84(4326)
  const geoKeys = [
    1, 1, 0, 3,
    1024, 0, 1, 2,
    1025, 0, 1, 1,
    2048, 0, 1, 4326,
  ]; // 16 * 2 = 32 bytes

  const numTags = 14;
  const headerSize = 8;
  const ifdOffset = headerSize;
  const ifdSize = 2 + numTags * 12 + 4; // 174 bytes

  const align4 = (n: number) => (n + 3) & ~3;
  let cursor = align4(ifdOffset + ifdSize);

  const bitsOffset = cursor;
  cursor = align4(cursor + bitsBytes);

  const sampleFmtOffset = cursor;
  cursor = align4(cursor + sampleFmtBytes);

  const pixelScaleOffset = cursor;
  cursor = align4(cursor + pixelScaleDoubles.length * 8);

  const tiepointOffset = cursor;
  cursor = align4(cursor + tiepointDoubles.length * 8);

  const geoKeyOffset = cursor;
  cursor = align4(cursor + geoKeys.length * 2);

  const pixelDataOffset = cursor;
  const totalBytes = pixelDataOffset + pixelByteLength;

  const buf = new ArrayBuffer(totalBytes);
  const dv = new DataView(buf);

  // TIFF Header (Little-endian "II", magic 42, IFD offset)
  dv.setUint8(0, 0x49);
  dv.setUint8(1, 0x49);
  dv.setUint16(2, 42, true);
  dv.setUint32(4, ifdOffset, true);

  let pos = ifdOffset;
  dv.setUint16(pos, numTags, true);
  pos += 2;

  const writeTag = (tag: number, type: number, count: number, valueOrOffset: number) => {
    dv.setUint16(pos, tag, true);
    dv.setUint16(pos + 2, type, true);
    dv.setUint32(pos + 4, count, true);
    if (type === 3 && count === 1) {
      dv.setUint16(pos + 8, valueOrOffset, true);
      dv.setUint16(pos + 10, 0, true);
    } else if (type === 3 && count === 2) {
      dv.setUint16(pos + 8, valueOrOffset & 0xffff, true);
      dv.setUint16(pos + 10, (valueOrOffset >>> 16) & 0xffff, true);
    } else {
      dv.setUint32(pos + 8, valueOrOffset, true);
    }
    pos += 12;
  };

  // Tags MUST be sorted ascending by Tag ID
  const SHORT = 3;
  const LONG = 4;
  const DOUBLE = 12;

  writeTag(256, LONG, 1, width);
  writeTag(257, LONG, 1, height);
  if (B === 1) {
    writeTag(258, SHORT, 1, 32);
  } else if (B === 2) {
    writeTag(258, SHORT, 2, 32 | (32 << 16));
  } else {
    writeTag(258, SHORT, B, bitsOffset);
  }
  writeTag(259, SHORT, 1, 1); // Compression = None
  writeTag(262, SHORT, 1, 1); // Photometric = MinIsBlack
  writeTag(273, LONG, 1, pixelDataOffset);
  writeTag(277, SHORT, 1, B); // SamplesPerPixel
  writeTag(278, LONG, 1, height); // RowsPerStrip
  writeTag(279, LONG, 1, pixelByteLength); // StripByteCounts
  writeTag(284, SHORT, 1, 1); // PlanarConfiguration = Chunky (interleaved)
  if (B === 1) {
    writeTag(339, SHORT, 1, 3); // SampleFormat = IEEE float
  } else if (B === 2) {
    writeTag(339, SHORT, 2, 3 | (3 << 16));
  } else {
    writeTag(339, SHORT, B, sampleFmtOffset);
  }
  writeTag(33550, DOUBLE, 3, pixelScaleOffset);
  writeTag(33922, DOUBLE, 6, tiepointOffset);
  writeTag(34735, SHORT, geoKeys.length, geoKeyOffset);

  // Next IFD offset = 0
  dv.setUint32(pos, 0, true);

  // Write extra tag arrays
  if (needsBitsExtra) {
    for (let b = 0; b < B; b++) dv.setUint16(bitsOffset + b * 2, 32, true);
  }
  if (needsSampleFmtExtra) {
    for (let b = 0; b < B; b++) dv.setUint16(sampleFmtOffset + b * 2, 3, true);
  }
  for (let i = 0; i < pixelScaleDoubles.length; i++) {
    dv.setFloat64(pixelScaleOffset + i * 8, pixelScaleDoubles[i], true);
  }
  for (let i = 0; i < tiepointDoubles.length; i++) {
    dv.setFloat64(tiepointOffset + i * 8, tiepointDoubles[i], true);
  }
  for (let i = 0; i < geoKeys.length; i++) {
    dv.setUint16(geoKeyOffset + i * 2, geoKeys[i], true);
  }

  // Write chunky interleaved float32 pixel data
  let pxOffset = pixelDataOffset;
  const totalPixels = width * height;
  for (let i = 0; i < totalPixels; i++) {
    for (let b = 0; b < B; b++) {
      dv.setFloat32(pxOffset, bands[b][i], true);
      pxOffset += 4;
    }
  }

  return buf;
}

export interface ParsedCsv {
  headers: string[];
  rows: Record<string, string>[];
}

/** Lightweight RFC-4180 CSV parser for local ground-truth or multi-pass tables. */
export function parseCsvText(text: string): ParsedCsv {
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  if (lines.length === 0) return { headers: [], rows: [] };

  const splitLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = splitLine(lines[0]).map((h) => h.trim());
  const rows: Record<string, string>[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cells = splitLine(lines[i]);
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rec[h] = cells[idx] ?? '';
    });
    rows.push(rec);
  }
  return { headers, rows };
}

export function buildCsvString(headers: string[], rows: (string | number)[][]): string {
  const esc = (v: string | number) => {
    const s = String(v);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  return [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n') + '\n';
}

export function buildGeoJsonPoints(
  points: { lon: number; lat: number; properties: Record<string, string | number> }[],
): string {
  return JSON.stringify(
    {
      type: 'FeatureCollection',
      features: points.map((pt) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [pt.lon, pt.lat] },
        properties: pt.properties,
      })),
    },
    null,
    2,
  );
}
