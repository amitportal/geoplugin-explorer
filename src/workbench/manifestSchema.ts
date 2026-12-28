// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Shared GeoPlugin v0.1.0 Manifest Contract & Strict Schema Validator.
 *
 * Matches `geoplugin/src/geoplugin/spec.py` (`GeoPluginManifest.from_dict` and `.validate()`)
 * across browser exports, Vitest suites, and Cloudflare Worker validation with zero external deps.
 *
 * Author: Amit Kumar <k.a.m.i.t@protonmail.com>
 */

export const GEOPLUGIN_SPEC_VERSION = '0.1.0';

/** Strict projected UTM EPSG codes: zones 01–60 North (32601–32660) and South (32701–32760). */
export const VALID_UTM_CRS_RE = /^EPSG:(326|327)(0[1-9]|[1-5]\d|60)$/;

export type SpatialClass =
  | 'class_1_fine_surface'
  | 'class_2_coarse_forcing'
  | 'class_3_activity_flow';

export type ScaleType = 'metric_preserving' | 'unit_sphere_int8';

export type TemporalMode =
  | 'static'
  | 'annual_2026'
  | 'monsoon_2026_all_weather'
  | 'causal_overpass_utc';

export const VALID_SPATIAL_CLASSES: ReadonlySet<string> = new Set<SpatialClass>([
  'class_1_fine_surface',
  'class_2_coarse_forcing',
  'class_3_activity_flow',
]);

export const VALID_SCALE_TYPES: ReadonlySet<string> = new Set<ScaleType>([
  'metric_preserving',
  'unit_sphere_int8',
]);

export const VALID_TEMPORAL_MODES: ReadonlySet<string> = new Set<TemporalMode>([
  'static',
  'annual_2026',
  'monsoon_2026_all_weather',
  'causal_overpass_utc',
]);

export interface GeoPluginManifest {
  plugin_id: string;
  spec_version: string;
  spatial_class: SpatialClass;
  native_support_radius_m: number;
  scale_type: ScaleType;
  temporal_mode: TemporalMode;
  grid_crs: string;
  pixel_size_m: number;
  origin_x_m: number;
  origin_y_m: number;
  shape_hw: [number, number];
  start_utc: string;
  end_utc: string;
  channel_names: string[];
  units: string[];
  validity_channel_indices: number[];
  source_provenance: Record<string, unknown>;
  requires_site_centring_audit?: boolean;
}

export interface ManifestSchemaValidationResult {
  valid: boolean;
  errors: string[];
  manifest?: GeoPluginManifest;
}

function isSnapped10m(val: number): boolean {
  if (!Number.isFinite(val)) return false;
  const rem = Math.abs(val % 10);
  return rem <= 1e-6 || Math.abs(rem - 10) <= 1e-6;
}

function parseIsoUtcTimestamp(raw: unknown): number | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!/^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?)?$/.test(trimmed)) {
    return null;
  }
  const ms = Date.parse(trimmed);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Validate any unknown JSON payload against the exact 16-field GeoPlugin v0.1.0 contract
 * enforced by `geoplugin.spec.GeoPluginManifest.from_dict()` and `.validate()`.
 */
export function validateGeoPluginManifestObject(raw: unknown): ManifestSchemaValidationResult {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { valid: false, errors: ['Manifest must be a JSON object.'] };
  }
  const d = raw as Record<string, unknown>;

  const pluginId = d.plugin_id;
  if (typeof pluginId !== 'string' || pluginId.length === 0 || /\s/.test(pluginId)) {
    errors.push('Invalid or missing plugin_id (must be a non-empty string without whitespace).');
  }

  if (d.spec_version !== GEOPLUGIN_SPEC_VERSION) {
    errors.push(`Unsupported or missing spec_version (expected "${GEOPLUGIN_SPEC_VERSION}").`);
  }

  if (typeof d.spatial_class !== 'string' || !VALID_SPATIAL_CLASSES.has(d.spatial_class)) {
    errors.push('Invalid or missing spatial_class.');
  }

  if (typeof d.scale_type !== 'string' || !VALID_SCALE_TYPES.has(d.scale_type)) {
    errors.push('Invalid or missing scale_type.');
  }

  if (typeof d.temporal_mode !== 'string' || !VALID_TEMPORAL_MODES.has(d.temporal_mode)) {
    errors.push('Invalid or missing temporal_mode.');
  }

  const radius = Number(d.native_support_radius_m);
  if (typeof d.native_support_radius_m !== 'number' || !Number.isFinite(radius) || radius <= 0) {
    errors.push('Invalid or missing native_support_radius_m (must be a finite number > 0).');
  } else {
    if (d.spatial_class === 'class_1_fine_surface' && radius >= 500) {
      errors.push('class_1_fine_surface requires native_support_radius_m < 500 m.');
    }
    if (d.spatial_class === 'class_2_coarse_forcing' && radius < 500) {
      errors.push('class_2_coarse_forcing requires native_support_radius_m >= 500 m.');
    }
  }

  if (typeof d.grid_crs !== 'string' || !VALID_UTM_CRS_RE.test(d.grid_crs)) {
    errors.push('Invalid or missing grid_crs (must be projected UTM EPSG:32601-32660 or EPSG:32701-32760).');
  }

  if (typeof d.pixel_size_m !== 'number' || !Number.isFinite(d.pixel_size_m) || Math.abs(d.pixel_size_m - 10.0) > 1e-6) {
    errors.push('pixel_size_m must be 10.0.');
  }

  if (typeof d.origin_x_m !== 'number' || !isSnapped10m(d.origin_x_m)) {
    errors.push('origin_x_m must be a finite number snapped to an integer multiple of 10 m.');
  }

  if (typeof d.origin_y_m !== 'number' || !isSnapped10m(d.origin_y_m)) {
    errors.push('origin_y_m must be a finite number snapped to an integer multiple of 10 m.');
  }

  if (
    !Array.isArray(d.shape_hw) ||
    d.shape_hw.length !== 2 ||
    !Number.isInteger(d.shape_hw[0]) ||
    !Number.isInteger(d.shape_hw[1]) ||
    d.shape_hw[0] <= 0 ||
    d.shape_hw[1] <= 0
  ) {
    errors.push('shape_hw must be a [height, width] pair of positive integers.');
  }

  const startMs = parseIsoUtcTimestamp(d.start_utc);
  const endMs = parseIsoUtcTimestamp(d.end_utc);
  if (startMs === null || endMs === null) {
    errors.push('start_utc and end_utc must be valid ISO-8601 UTC timestamps.');
  } else if (startMs > endMs) {
    errors.push('start_utc must be <= end_utc.');
  }

  const chNamesValid =
    Array.isArray(d.channel_names) &&
    d.channel_names.length > 0 &&
    d.channel_names.every((c) => typeof c === 'string' && c.length > 0);
  if (!chNamesValid) {
    errors.push('channel_names must be a non-empty array of strings.');
  }

  const unitsValid =
    Array.isArray(d.units) &&
    d.units.every((u) => typeof u === 'string' && u.length > 0) &&
    (!chNamesValid || d.units.length === (d.channel_names as unknown[]).length);
  if (!unitsValid) {
    errors.push('units must be an array of strings with the same length as channel_names.');
  }

  const numCh = chNamesValid ? (d.channel_names as unknown[]).length : 0;
  const valIdxValid =
    Array.isArray(d.validity_channel_indices) &&
    d.validity_channel_indices.every(
      (idx) => typeof idx === 'number' && Number.isInteger(idx) && idx >= 0 && (numCh === 0 || idx < numCh),
    );
  if (!valIdxValid) {
    errors.push('validity_channel_indices must be an array of valid integer channel indices.');
  }

  if (
    d.source_provenance !== undefined &&
    (d.source_provenance === null || typeof d.source_provenance !== 'object' || Array.isArray(d.source_provenance))
  ) {
    errors.push('source_provenance must be a plain object when provided.');
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    manifest: {
      plugin_id: d.plugin_id as string,
      spec_version: d.spec_version as string,
      spatial_class: d.spatial_class as SpatialClass,
      native_support_radius_m: d.native_support_radius_m as number,
      scale_type: d.scale_type as ScaleType,
      temporal_mode: d.temporal_mode as TemporalMode,
      grid_crs: d.grid_crs as string,
      pixel_size_m: d.pixel_size_m as number,
      origin_x_m: d.origin_x_m as number,
      origin_y_m: d.origin_y_m as number,
      shape_hw: [(d.shape_hw as number[])[0], (d.shape_hw as number[])[1]],
      start_utc: d.start_utc as string,
      end_utc: d.end_utc as string,
      channel_names: [...(d.channel_names as string[])],
      units: [...(d.units as string[])],
      validity_channel_indices: [...(d.validity_channel_indices as number[])],
      source_provenance: d.source_provenance ? { ...(d.source_provenance as Record<string, unknown>) } : {},
      requires_site_centring_audit: (d.native_support_radius_m as number) >= 1000.0,
    },
  };
}
