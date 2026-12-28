// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
  applyChannelIccProjector,
  buildGeoPluginManifest,
  compileForwardWeights,
  computeChannelSiteIcc,
  cosineSimilaritySearch,
  parseSafetensorsHeader,
  predictFromSafetensorsBuffer,
  seededKMeans,
  snapBboxTo10mUtmGrid,
  validateGeoPluginBounds,
  validateGeoPluginManifestObject,
} from '../src/workbench/geopluginBoundsAndCompiler';
import {
  assertNoCredentialsInPayload,
  computeTerrainMorphFromPatch,
  resolveSharingPolicy,
} from '../src/workbench/regionAutoStreamer';
import {
  handleApiRequest,
  isAllowedNasaUrl,
  parseValidByteRange,
  type D1DatabaseLike,
  type D1PreparedStatementLike,
  type Env,
} from '../worker/index';
import { escapeHtml, safeGithubCommitUrl } from '../src/ui/escapeHtml';

function createMockD1(): { db: D1DatabaseLike; contributions: Record<string, unknown>[]; signatures: Record<string, unknown>[] } {
  const contributions: Record<string, unknown>[] = [];
  const signatures: Record<string, unknown>[] = [];

  const db: D1DatabaseLike = {
    prepare(query: string): D1PreparedStatementLike {
      let bound: unknown[] = [];
      const stmt: D1PreparedStatementLike = {
        bind(...values: unknown[]) {
          bound = values;
          return stmt;
        },
        async all<T>() {
          if (query.includes('FROM community_contributions')) {
            return { results: contributions as T[] };
          }
          if (query.includes('FROM letter_signatures')) {
            return { results: signatures.filter((s) => s.display_publicly === 1) as T[] };
          }
          return { results: [] };
        },
        async first<T>() {
          if (query.includes('COUNT(*)')) {
            return { cnt: signatures.length } as T;
          }
          return null;
        },
        async run() {
          if (query.includes('INSERT INTO community_contributions')) {
            contributions.push({
              id: bound[0],
              created_at: bound[1],
              region_name: bound[2],
              bbox_json: bound[3],
              utm_crs: bound[4],
              credential_mode: bound[5],
              contributor_label: bound[11],
            });
          } else if (query.includes('INSERT INTO letter_signatures')) {
            signatures.push({
              id: bound[0],
              created_at: bound[1],
              full_name: bound[2],
              role_background: bound[3],
              organization_or_district: bound[4],
              country: bound[5],
              comment: bound[6],
              display_publicly: bound[7],
            });
          }
          return { success: true };
        },
      };
      return stmt;
    },
  };
  return { db, contributions, signatures };
}

describe('GeoPlugin 10 m UTM snapping, Five Operating Bounds, & ChannelICCProjector', () => {
  it('snaps bounding boxes strictly to integer 10 m UTM origins', () => {
    const utm = snapBboxTo10mUtmGrid([85.80, 20.20, 85.90, 20.30]);
    expect(utm.epsg).toBe('EPSG:32645');
    expect(utm.originXM % 10).toBe(0);
    expect(utm.originYM % 10).toBe(0);
    expect(utm.pixelSizeM).toBe(10);
    expect(utm.areaKm2).toBeGreaterThan(80);
  });

  it('detects site-constant regional shortcut channels via ICC and projects only ICC >= 0.50 channels', () => {
    const features: number[][] = [];
    const sites: string[] = [];
    const uniform: number[] = [];
    for (let s = 0; s < 4; s++) {
      for (let i = 0; i < 20; i++) {
        // Channel 0: regional site constant (ICC ~ 1.0); Channel 1: pure local contrast (ICC ~ 0.0)
        const ch0 = (s + 1) * 10.0 + ((i % 3) - 1) * 0.02;
        const ch1 = ((i - 10) / 5.0) * (i % 2 === 0 ? 1 : -1);
        features.push([ch0, ch1]);
        sites.push(`S${s}`);
        uniform.push(1);
      }
    }
    const prof = computeChannelSiteIcc(features, sites, uniform);
    expect(prof.iccPerChannel[0]).toBeGreaterThan(0.99);
    expect(prof.iccPerChannel[1]).toBeLessThan(0.2);

    const proj = applyChannelIccProjector(features, sites, uniform, 0.50);
    expect(proj.flaggedIndices).toEqual([0]);
    // Low-ICC channel 1 must remain bit-identical
    for (let i = 0; i < features.length; i++) {
      expect(proj.projected[i][1]).toBe(features[i][1]);
    }
    // High-ICC channel 0 must be zero-centred per site
    const s0Mean = proj.projected.slice(0, 20).reduce((a, r) => a + r[0], 0) / 20;
    expect(Math.abs(s0Mean)).toBeLessThan(1e-6);

    const manifest = buildGeoPluginManifest({
      pluginId: 'Test_Plugin_2D',
      spatialClass: 'class_1_fine_surface',
      nativeSupportRadiusM: 30,
      bbox: [85.80, 20.20, 85.90, 20.30],
      channelNames: ['regional_k', 'local_anom'],
      units: ['K', 'K'],
      validityChannelIndices: [],
      temporalMode: 'annual_2026',
      timeWindowUtc: ['2026-01-01T00:00:00Z', '2026-12-31T23:59:59Z'],
    });
    expect(manifest.grid_crs).toBe('EPSG:32645');
    expect(manifest.shape_hw).toHaveLength(2);
    expect(manifest.start_utc).toBe('2026-01-01T00:00:00Z');
    expect(manifest.end_utc).toBe('2026-12-31T23:59:59Z');
    expect(manifest.units).toEqual(['K', 'K']);

    const audit = validateGeoPluginBounds(manifest, features, sites, uniform);
    expect(audit.manifestValid).toBe(true);
    expect(audit.utmSnapped10m).toBe(true);
    expect(audit.finite100Pct).toBe(true);
    expect(audit.flaggedChannels).toEqual([0]);
    expect(audit.directAdditivePass).toBe(false);
    expect(audit.recommendedMode).toBe('temporal_causal_or_site_centred');

    // Invalid UTM zone numbers outside 01-60 must be rejected
    const badZone = validateGeoPluginManifestObject({ ...manifest, grid_crs: 'EPSG:32699' });
    expect(badZone.valid).toBe(false);
    const zeroZone = validateGeoPluginManifestObject({ ...manifest, grid_crs: 'EPSG:32600' });
    expect(zeroZone.valid).toBe(false);
    const badUnits = validateGeoPluginManifestObject({ ...manifest, units: ['K'] });
    expect(badUnits.valid).toBe(false);
  });

  it('compiles convex dual-block weights with self-contained metadata and predicts directly from unprojected inputs', () => {
    const zHost: number[][] = [];
    const sRaw: number[][] = [];
    const labels: string[] = [];
    const sites: string[] = [];
    const uniform: number[] = [];
    for (let s = 0; s < 4; s++) {
      for (let i = 0; i < 16; i++) {
        const isWet = i < 8;
        zHost.push([Math.sin(i + s) * 0.2, Math.cos(i) * 0.2, 0.1, -0.1]);
        // Channel 0 has high regional site offset (ICC >= 0.50); Channel 1 is purely local
        sRaw.push([(s + 1) * 20.0 + (isWet ? 1.8 : -1.8), isWet ? 0.9 : -0.9]);
        labels.push(isWet ? 'Wet_Paddy' : 'Dry_Upland');
        sites.push(`Site_${s}`);
        uniform.push(1);
      }
    }
    const iccRes = applyChannelIccProjector(sRaw, sites, uniform, 0.50);
    expect(iccRes.flaggedIndices).toEqual([0]);

    const compiled = compileForwardWeights(zHost, iccRes.projected, labels, sites, [0.0, 0.5, 1.0], {
      featureChannelNames: ['regional_moisture_offset', 'local_wetness_contrast'],
      projectedChannelIndices: iccRes.flaggedIndices,
      minUniformRef: iccRes.minUniformRef,
      hostDim: 4,
      hostCheckpoint: 'TESSERA_v2_test_host',
      pluginStack: 'Test_Moisture_2D',
    });
    expect(compiled.compiledMacroF1).toBeGreaterThan(compiled.hostOnlyMacroF1);
    expect(compiled.safetensorsBytes).toBeGreaterThan(100);
    expect(compiled.safetensorsBytes).toBeLessThan(20_000);

    const parsed = parseSafetensorsHeader(compiled.safetensorsBuffer);
    expect(parsed.header).toHaveProperty('w_host_raw');
    expect(parsed.header).toHaveProperty('w_plugin_raw');
    expect(parsed.header).toHaveProperty('bias_raw');
    expect(parsed.header).toHaveProperty('classes');
    const meta = parsed.header.__metadata__ as Record<string, string>;
    expect(JSON.parse(meta.feature_channel_names)).toEqual(['regional_moisture_offset', 'local_wetness_contrast']);
    expect(JSON.parse(meta.projected_channel_indices)).toEqual([0]);
    expect(meta.min_uniform_ref).toBe('2');
    expect(meta.host_dim).toBe('4');
    expect(meta.host_checkpoint).toBe('TESSERA_v2_test_host');

    expect(compiled.predict([0, 0, 0, 0], [2.0, 1.0])).toBe('Wet_Paddy');
    expect(compiled.predict([0, 0, 0, 0], [-2.0, -1.0])).toBe('Dry_Upland');

    // Self-contained inference from UNPROJECTED inputs must match compiled.predict on projected inputs bit-for-bit
    const directPreds = zHost.map((z, i) => compiled.predict(z, iccRes.projected[i]));
    const bundlePreds = predictFromSafetensorsBuffer(compiled.safetensorsBuffer, zHost, sRaw, sites, uniform);
    expect(bundlePreds).toEqual(directPreds);
  });

  it('supports instant cosine similarity search, seeded K-means, and local DEM terrain morphometry', () => {
    const vecs = [
      [1, 0, 0],
      [0.98, 0.05, 0],
      [0, 1, 0],
      [0, 0.99, 0.05],
    ];
    const sims = cosineSimilaritySearch(vecs, 0);
    expect(sims[0]).toBeCloseTo(1.0, 5);
    expect(sims[1]).toBeGreaterThan(0.99);
    expect(sims[2]).toBeLessThan(0.1);

    const clusters = seededKMeans(vecs, 2, 42);
    expect(clusters[0]).toBe(clusters[1]);
    expect(clusters[2]).toBe(clusters[3]);
    expect(clusters[0]).not.toBe(clusters[2]);

    const dem = new Float32Array(16).fill(250);
    dem[5] = 280;
    const morph = computeTerrainMorphFromPatch(dem, 4, 4, 30.0);
    expect(morph).toHaveLength(8);
    expect(morph.every((band) => band.every((v) => Number.isFinite(v)))).toBe(true);
  });
});

describe('Transparent Credential Modes & Sharing Policy Enforcement', () => {
  it('enforces mandatory sharing and acknowledgement in shared NASA test-case mode', () => {
    const blocked = resolveSharingPolicy({
      mode: 'shared_nasa_test',
      userAcknowledgedPolicy: false,
      optOutSharingRequested: true,
    });
    expect(blocked.allowedToRun).toBe(false);
    expect(blocked.canOptOut).toBe(false);
    expect(blocked.willShareProcessedResults).toBe(true);

    const allowed = resolveSharingPolicy({
      mode: 'shared_nasa_test',
      userAcknowledgedPolicy: true,
      optOutSharingRequested: true, // ignored when using shared credentials!
    });
    expect(allowed.allowedToRun).toBe(true);
    expect(allowed.canOptOut).toBe(false);
    expect(allowed.willShareProcessedResults).toBe(true);
  });

  it('defaults to sharing ON in BYOK mode while honoring private opt-out when user supplies own keys', () => {
    const byokDefault = resolveSharingPolicy({
      mode: 'byok',
      nasaEarthdataToken: 'user_dummy_token_local_only',
      userAcknowledgedPolicy: true,
      optOutSharingRequested: false,
    });
    expect(byokDefault.allowedToRun).toBe(true);
    expect(byokDefault.canOptOut).toBe(true);
    expect(byokDefault.willShareProcessedResults).toBe(true);

    const byokPrivate = resolveSharingPolicy({
      mode: 'byok',
      geeOAuthToken: 'user_dummy_gee_oauth',
      geeProjectId: 'my-gcp-project',
      userAcknowledgedPolicy: true,
      optOutSharingRequested: true,
    });
    expect(byokPrivate.allowedToRun).toBe(true);
    expect(byokPrivate.willShareProcessedResults).toBe(false);
  });

  it('blocks any payload containing credential-like keys before submission', () => {
    expect(() =>
      assertNoCredentialsInPayload({ region_name: 'Odisha', nested: { nasaEarthdataToken: 'nope' } }),
    ).toThrow(/Security guard/);
    expect(() =>
      assertNoCredentialsInPayload({ region_name: 'Odisha', metrics: { macro_f1: 0.6057 } }),
    ).not.toThrow();
  });
});

describe('Cloudflare Worker API (NASA Proxy Guard, Contributions D1, Open Letter Signatures)', () => {
  it('allowlists only official HTTPS NASA Earthdata / ASF hosts and bounded byte ranges', () => {
    expect(isAllowedNasaUrl('https://datapool.asf.alaska.edu/NISAR/sample.h5')).toBe(true);
    expect(isAllowedNasaUrl('https://nisar.asf.earthdatacloud.nasa.gov/foo.h5')).toBe(true);
    expect(isAllowedNasaUrl('http://datapool.asf.alaska.edu/insecure.h5')).toBe(false);
    expect(isAllowedNasaUrl('https://evil.example.com/steal')).toBe(false);

    expect(parseValidByteRange('bytes=0-1023')).toEqual({ start: 0, end: 1023 });
    expect(parseValidByteRange('bytes=0-99999999')).toBeNull();
    expect(parseValidByteRange('bytes=500-100')).toBeNull();
  });

  it('stores validated community contributions in D1 and rejects empty manifests or payloads leaking credentials', async () => {
    const mock = createMockD1();
    const env: Env = { DB: mock.db };

    const validManifest = buildGeoPluginManifest({
      pluginId: 'GeoPlugin_Odisha',
      spatialClass: 'class_1_fine_surface',
      nativeSupportRadiusM: 30,
      bbox: [85.8, 20.2, 85.9, 20.3],
      channelNames: ['slope_deg_norm', 'lband_coh_median'],
      units: ['normalized_deg', 'coherence_0_1'],
      validityChannelIndices: [],
      temporalMode: 'monsoon_2026_all_weather',
      timeWindowUtc: ['2026-06-01T00:00:00Z', '2026-10-15T23:59:59Z'],
      gridWidthPx: 24,
      gridHeightPx: 24,
    });

    const badCredReq = new Request('https://api.example/api/v1/contributions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ region_name: 'Test', api_key: 'leaked', manifest: validManifest }),
    });
    expect((await handleApiRequest(badCredReq, env)).status).toBe(400);

    // Empty manifest {} must be rejected with HTTP 400
    const emptyManifestReq = new Request('https://api.example/api/v1/contributions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        region_name: 'Empty Manifest Attempt',
        credential_mode: 'zero_account_opt_in',
        manifest: {},
      }),
    });
    const emptyRes = await handleApiRequest(emptyManifestReq, env);
    expect(emptyRes.status).toBe(400);

    // Invalid UTM zone EPSG:32699 must also be rejected with HTTP 400
    const badZoneReq = new Request('https://api.example/api/v1/contributions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        region_name: 'Bad UTM Attempt',
        credential_mode: 'zero_account_opt_in',
        manifest: { ...validManifest, grid_crs: 'EPSG:32699' },
      }),
    });
    expect((await handleApiRequest(badZoneReq, env)).status).toBe(400);

    const goodReq = new Request('https://api.example/api/v1/contributions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        region_name: 'Odisha Coastal Paddy',
        bbox: [85.8, 20.2, 85.9, 20.3],
        credential_mode: 'shared_nasa_test',
        plugins_used: ['Terrain_Morph_8D', 'NISAR_Stats_12D'],
        manifest: validManifest,
        bounds_audit: { utmSnapped10m: true, maxIcc: 0.42 },
        metrics: { macro_f1: 0.61 },
        contributor_label: 'District GIS Team',
      }),
    });
    const goodRes = await handleApiRequest(goodReq, env);
    expect(goodRes.status).toBe(201);
    expect(mock.contributions).toHaveLength(1);
    expect(mock.contributions[0].utm_crs).toBe('EPSG:32645');

    const listRes = await handleApiRequest(new Request('https://api.example/api/v1/contributions'), env);
    const listJson = (await listRes.json()) as { total: number };
    expect(listJson.total).toBe(1);
  });

  it('records public and count-only Open Letter signatures for NASA & ISRO cleanly in D1', async () => {
    const mock = createMockD1();
    const env: Env = { DB: mock.db };

    const pubReq = new Request('https://api.example/api/v1/letter/sign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: 'Dr. Meera Nair',
        role_background: 'Hydrologist / Water Engineer',
        organization_or_district: 'State Water Resources Office',
        country: 'India',
        comment: 'Seasonal 10 m COGs would save weeks of district flood work.',
        display_publicly: true,
      }),
    });
    const privReq = new Request('https://api.example/api/v1/letter/sign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        full_name: 'Private Signatory',
        role_background: 'Farmer / FPO Member',
        organization_or_district: 'Odisha Block',
        country: 'India',
        display_publicly: false,
      }),
    });

    expect((await handleApiRequest(pubReq, env)).status).toBe(201);
    expect((await handleApiRequest(privReq, env)).status).toBe(201);

    const sigRes = await handleApiRequest(new Request('https://api.example/api/v1/letter/signatures'), env);
    const sigJson = (await sigRes.json()) as { total_count: number; public_signatories: { full_name: string }[] };
    expect(sigJson.total_count).toBe(2);
    expect(sigJson.public_signatories).toHaveLength(1);
    expect(sigJson.public_signatories[0].full_name).toBe('Dr. Meera Nair');
  });

  it('escapes untrusted HTML and blocks non-GitHub or javascript: URLs before DOM rendering', () => {
    expect(escapeHtml('<img src=x onerror="alert(1)"> & \'test\'')).toBe(
      '&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; &#39;test&#39;',
    );
    expect(safeGithubCommitUrl('javascript:alert(1)')).toBeNull();
    expect(safeGithubCommitUrl('https://evil.example.com/amitportal/geoplugin-explorer')).toBeNull();
    expect(safeGithubCommitUrl('http://github.com/amitportal/geoplugin-explorer')).toBeNull();
    expect(safeGithubCommitUrl('https://github.com/amitportal/geoplugin-explorer/commit/abc123')).toBe(
      'https://github.com/amitportal/geoplugin-explorer/commit/abc123',
    );
  });

  it('rejects disallowed hosts, missing policy, and bad ranges on /api/v1/nasa-proxy before token availability', async () => {
    const env: Env = {};

    const noPolicy = await handleApiRequest(
      new Request('https://api.example/api/v1/nasa-proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetUrl: 'https://datapool.asf.alaska.edu/test.h5', range: 'bytes=0-10' }),
      }),
      env,
    );
    expect(noPolicy.status).toBe(400);

    const badHost = await handleApiRequest(
      new Request('https://api.example/api/v1/nasa-proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetUrl: 'https://evil.example.com/x', range: 'bytes=0-10', policyAcknowledged: true }),
      }),
      env,
    );
    expect(badHost.status).toBe(403);

    const badRange = await handleApiRequest(
      new Request('https://api.example/api/v1/nasa-proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUrl: 'https://datapool.asf.alaska.edu/test.h5',
          range: 'bytes=0-99999999',
          policyAcknowledged: true,
        }),
      }),
      env,
    );
    expect(badRange.status).toBe(400);

    const validUnprovisioned = await handleApiRequest(
      new Request('https://api.example/api/v1/nasa-proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUrl: 'https://datapool.asf.alaska.edu/test.h5',
          range: 'bytes=0-10',
          policyAcknowledged: true,
        }),
      }),
      env,
    );
    expect(validUnprovisioned.status).toBe(503);
  });
});
