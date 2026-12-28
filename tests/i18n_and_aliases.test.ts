// SPDX-License-Identifier: AGPL-3.0-or-later
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { TRANSLATIONS } from '../src/i18n/translations';
import {
  CHANNEL_ALIASES,
  PRIMARY_TEST_ALIASES,
  STREAM_ALIASES,
  formatBandDropdownLabel,
  formatPrimaryOutcome,
  getChannelAlias,
} from '../src/i18n/channelAliases';
import {
  analyzeSelectedSpot,
  computeAreaKm2FromBbox,
  standardizedCosineSimilarity,
} from '../src/workbench/spotInspector';

function collectStrings(obj: unknown, out: string[] = []): string[] {
  if (typeof obj === 'string') {
    out.push(obj);
  } else if (Array.isArray(obj)) {
    for (const item of obj) collectStrings(item, out);
  } else if (obj && typeof obj === 'object') {
    for (const val of Object.values(obj)) collectStrings(val, out);
  }
  return out;
}

describe('UTF-8 NFC Hindi compliance, tone, and bilingual human aliases', () => {
  it('ensures all English and Hindi translation strings are clean UTF-8 NFC with zero mojibake or HTML Devanagari entities', () => {
    const hiStrings = [
      ...collectStrings(TRANSLATIONS.hi),
      ...Object.values(CHANNEL_ALIASES).flatMap((v) => [v.hi, v.helpHi ?? '']),
      ...Object.values(STREAM_ALIASES).map((v) => v.hi),
      ...Object.values(PRIMARY_TEST_ALIASES).map((v) => v.hi),
    ];

    expect(hiStrings.length).toBeGreaterThan(80);
    for (const s of hiStrings) {
      expect(s).toBe(s.normalize('NFC'));
      expect(s).not.toContain('\uFFFD');
      expect(s).not.toMatch(/&#23\d\d;/);
    }

    const mainSource = readFileSync(resolve(process.cwd(), 'src/main.ts'), 'utf8');
    expect(mainSource).toBe(mainSource.normalize('NFC'));
    expect(mainSource).not.toMatch(/&#23\d\d;/);
  });

  it('contains zero condescending phrasing across English and Hindi copy', () => {
    const forbidden = /\b(plain english|plain hindi|plain-language|plain language|for beginners|non-technical|dummies|layman|layperson|dumbed down)\b/i;
    const allStrings = [
      ...collectStrings(TRANSLATIONS.en),
      ...collectStrings(TRANSLATIONS.hi),
      ...collectStrings(CHANNEL_ALIASES),
      ...collectStrings(PRIMARY_TEST_ALIASES),
    ];
    for (const s of allStrings) {
      expect(s).not.toMatch(forbidden);
    }
  });

  it('covers every verified study channel, RegionAutoStreamer band, and all 36 primary tests in both EN and HI', () => {
    const sample = JSON.parse(
      readFileSync(resolve(process.cwd(), 'public/data/verified_geoplugin_sample.json'), 'utf8'),
    ) as {
      plugin_za32_channel_names: string[];
      nisar_stats_12d_names: string[];
      met_causal_8d_names: string[];
    };

    const regionStreamerBands = [
      'slope_deg_norm',
      'aspect_sin',
      'aspect_cos',
      'tpi_50m_norm',
      'tpi_300m_norm',
      'tpi_1000m_norm',
      'tri_norm',
      'twi_proxy_norm',
      'road_presence_10m',
      'log_dist_major_arterial_norm',
      'rail_corridor_density_250m',
      'network_query_valid_flag',
      'lband_co_db_n_mean',
      'lband_rvi_l_mean',
      'lband_coh_median',
      'thermal_local_anom_210m',
    ];

    const allCodes = new Set([
      ...sample.plugin_za32_channel_names,
      ...sample.nisar_stats_12d_names,
      ...sample.met_causal_8d_names,
      ...regionStreamerBands,
    ]);

    for (const code of allCodes) {
      expect(CHANNEL_ALIASES[code], `Missing alias for channel ${code}`).toBeDefined();
      expect(getChannelAlias(code, 'en').length).toBeGreaterThan(3);
      expect(getChannelAlias(code, 'hi').length).toBeGreaterThan(3);
    }

    expect(formatBandDropdownLabel('slope_deg_norm', 'en', 1)).toBe('Layer 1: Hill Slope Steepness (slope_deg_norm)');
    expect(formatBandDropdownLabel('slope_deg_norm', 'hi', 1)).toBe('परत 1: ज़मीन की ढलान (slope_deg_norm)');

    const summary = JSON.parse(
      readFileSync(resolve(process.cwd(), 'public/data/verified_study_summary.json'), 'utf8'),
    ) as {
      primary_tests: { test_id: string; outcome: string }[];
      icc_bounds_table: { plugin_id: string }[];
    };

    expect(summary.primary_tests.length).toBe(36);
    for (const t of summary.primary_tests) {
      expect(PRIMARY_TEST_ALIASES[t.test_id], `Missing alias for test ${t.test_id}`).toBeDefined();
    }
    for (const row of summary.icc_bounds_table) {
      expect(STREAM_ALIASES[row.plugin_id], `Missing stream alias for ${row.plugin_id}`).toBeDefined();
    }

    // Verify H2 sidecar-vs-stats outcome clarifies that the 12 plain stats won!
    const h2Fmt = formatPrimaryOutcome('uscrn_rmse_sidecar_vs_stats_given_gcov_tessera', 'LOSS_HOLM', 'en');
    expect(h2Fmt.pillClass).toBe('pill-ok');
    expect(h2Fmt.label).toContain('12 Plain Stats Won');
  });

  it('produces human-readable bilingual Spot Inspector reports with real km² area and Google Maps verification links', () => {
    const bbox: [number, number, number, number] = [85.80, 20.30, 85.90, 20.40];
    const area = computeAreaKm2FromBbox(bbox);
    expect(area).toBeGreaterThan(100);
    expect(area).toBeLessThan(135);

    const bandNames = ['slope_deg_norm', 'twi_proxy_norm', 'lband_co_db_n_mean', 'lband_rvi_l_mean'];
    const rows = Array.from({ length: 16 }, (_, i) => {
      const isWet = i < 4;
      return {
        lon: 85.81 + (i % 4) * 0.02,
        lat: 20.39 - Math.floor(i / 4) * 0.02,
        features: isWet ? [0.05, 0.95, 0.90, 0.80] : [0.80, 0.10, 0.15, 0.20],
      };
    });
    const sims = standardizedCosineSimilarity(rows.map((r) => r.features), 0);
    expect(sims[0]).toBeCloseTo(1.0, 5);
    expect(sims[1]).toBeGreaterThan(0.95);
    expect(sims[15]).toBeLessThan(-0.5);

    const reportEn = analyzeSelectedSpot({
      queryIdx: 0,
      width: 4,
      height: 4,
      bbox,
      bandNames,
      rows,
      similarityScores: sims,
      lang: 'en',
    });
    expect(reportEn.strongCount).toBe(4);
    expect(reportEn.strongPct).toBeCloseTo(25.0, 1);
    expect(reportEn.googleMapsUrl).toContain('google.com/maps');
    expect(reportEn.osmUrl).toContain('openstreetmap.org');
    expect(reportEn.topTraits.length).toBe(4);
    expect(reportEn.topTraits[0].alias).not.toContain('_');

    const reportHi = analyzeSelectedSpot({
      queryIdx: 0,
      width: 4,
      height: 4,
      bbox,
      bandNames,
      rows,
      similarityScores: sims,
      lang: 'hi',
    });
    expect(reportHi.headline).toBe(reportHi.headline.normalize('NFC'));
    expect(reportHi.explanation).toBe(reportHi.explanation.normalize('NFC'));
    expect(reportHi.strongCount).toBe(4);
  });
});
