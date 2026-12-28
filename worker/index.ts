// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Cloudflare Worker API for GeoPlugin & NISAR-TESSERA Explorer
 * Author: Amit Kumar <k.a.m.i.t@protonmail.com>
 *
 * Responsibilities:
 *  - GET  /api/v1/health             -> Worker, D1, shared NASA proxy & GitHub sync capability flags
 *  - POST /api/v1/nasa-proxy         -> Strict domain-allowlisted, bounded byte-range NASA Earthdata proxy
 *                                       injecting server-side `env.NASA_EARTHDATA_TOKEN` (never sent to browser)
 *  - GET  /api/v1/contributions      -> Public catalog of community-processed `.geoplugin.json` regions & results
 *  - POST /api/v1/contributions      -> Validates zero credentials & 16-field `.geoplugin.json`, stores in D1,
 *                                       and commits processed manifest/summary to `amitportal/geoplugin-explorer`
 *  - GET  /api/v1/letter/signatures  -> Total signature count + public signatory wall for NASA/ISRO Open Letter
 *  - POST /api/v1/letter/sign        -> Stores Open Letter signature (public wall or count-only) in D1
 */

import { validateGeoPluginManifestObject } from '../src/workbench/manifestSchema';

export interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<{ success: boolean }>;
}

export interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
}

export interface AssetsBindingLike {
  fetch(request: Request): Promise<Response>;
}

export interface Env {
  ASSETS?: AssetsBindingLike;
  DB?: D1DatabaseLike;
  NASA_EARTHDATA_TOKEN?: string;
  GITHUB_PAT?: string;
  GITHUB_REPO?: string;
  ALLOWED_ORIGINS?: string;
}

export interface ExecutionContextLike {
  waitUntil(promise: Promise<unknown>): void;
}

const ALLOWED_NASA_HOSTS = [
  '.earthdata.nasa.gov',
  '.asf.alaska.edu',
  'datapool.asf.alaska.edu',
  'nisar.asf.earthdatacloud.nasa.gov',
];

const MAX_PROXY_RANGE_BYTES = 4 * 1024 * 1024; // 4 MiB per byte-range chunk
const MAX_CONTRIBUTION_BYTES = 1_500_000; // 1.5 MB processed JSON cap

function getCorsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin') ?? '';
  const allowed = (env.ALLOWED_ORIGINS ?? 'https://amitportal.github.io,http://localhost:5173,http://127.0.0.1:5173,http://localhost:8787')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  let isLocalOrigin = false;
  if (origin) {
    try {
      const parsedOrigin = new URL(origin);
      isLocalOrigin =
        parsedOrigin.protocol === 'http:' &&
        (parsedOrigin.hostname === 'localhost' || parsedOrigin.hostname === '127.0.0.1');
    } catch {
      isLocalOrigin = false;
    }
  }

  const allowOrigin =
    origin && (allowed.includes(origin) || isLocalOrigin)
      ? origin
      : 'https://amitportal.github.io';

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Range',
    'Vary': 'Origin',
  };
}

function jsonResponse(
  data: unknown,
  status: number,
  cors: Record<string, string>,
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...cors,
    },
  });
}

function hasCredentialLeak(obj: unknown): string | null {
  if (obj === null || obj === undefined || typeof obj !== 'object') return null;
  if (Array.isArray(obj)) {
    for (const item of obj) {
      const hit = hasCredentialLeak(item);
      if (hit) return hit;
    }
    return null;
  }
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    const low = k.toLowerCase();
    if (
      low.includes('token') ||
      low.includes('secret') ||
      low.includes('password') ||
      low.includes('authorization') ||
      low.includes('bearer') ||
      low.includes('api_key') ||
      low.includes('apikey')
    ) {
      return k;
    }
    const nested = hasCredentialLeak(v);
    if (nested) return nested;
  }
  return null;
}

export function isAllowedNasaUrl(rawUrl: string): boolean {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    return ALLOWED_NASA_HOSTS.some((suffix) =>
      suffix.startsWith('.') ? host.endsWith(suffix) : host === suffix,
    );
  } catch {
    return false;
  }
}

export function parseValidByteRange(rangeHeader: string | null): { start: number; end: number } | null {
  if (!rangeHeader) return null;
  const m = /^bytes=(\d+)-(\d+)$/.exec(rangeHeader.trim());
  if (!m) return null;
  const start = Number(m[1]);
  const end = Number(m[2]);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end < start) return null;
  if (end - start + 1 > MAX_PROXY_RANGE_BYTES) return null;
  return { start, end };
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function commitContributionToGitHub(
  env: Env,
  contributionId: string,
  regionSlug: string,
  payload: Record<string, unknown>,
): Promise<string | null> {
  if (!env.GITHUB_PAT) return null;
  const repo = env.GITHUB_REPO || 'amitportal/geoplugin-explorer';
  const day = new Date().toISOString().slice(0, 10);
  const filePath = `community_contributions/${day}_${regionSlug}_${contributionId.slice(0, 8)}/contribution.json`;
  const contentText = JSON.stringify(payload, null, 2) + '\n';
  const bytes = new TextEncoder().encode(contentText);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  const contentB64 = btoa(binary);

  const res = await fetch(`https://api.github.com/repos/${repo}/contents/${filePath}`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${env.GITHUB_PAT}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'geoplugin-explorer-worker/1.0',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: `community: integrate processed GeoPlugin region ${regionSlug} (${contributionId.slice(0, 8)})`,
      content: contentB64,
    }),
  });
  if (!res.ok) return null;
  const body = (await res.json()) as { content?: { html_url?: string } };
  return body.content?.html_url ?? null;
}

export async function handleApiRequest(
  request: Request,
  env: Env,
  ctx?: ExecutionContextLike,
): Promise<Response> {
  const cors = getCorsHeaders(request, env);
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: cors });
  }

  const url = new URL(request.url);
  const path = url.pathname;

  if (path === '/api/v1/health' && request.method === 'GET') {
    return jsonResponse(
      {
        ok: true,
        service: 'geoplugin-explorer-api',
        d1Ready: Boolean(env.DB),
        nasaSharedProxyConfigured: Boolean(env.NASA_EARTHDATA_TOKEN),
        githubIntegrationConfigured: Boolean(env.GITHUB_PAT),
        targetRepo: env.GITHUB_REPO || 'amitportal/geoplugin-explorer',
      },
      200,
      cors,
    );
  }

  if (path === '/api/v1/nasa-proxy' && request.method === 'POST') {
    const body = (await request.json().catch(() => null)) as {
      targetUrl?: string;
      range?: string;
      policyAcknowledged?: boolean;
    } | null;
    if (!body?.policyAcknowledged) {
      return jsonResponse(
        { error: 'Shared NASA test-case policy acknowledgement is required before proxying.' },
        400,
        cors,
      );
    }
    if (!body.targetUrl || !isAllowedNasaUrl(body.targetUrl)) {
      return jsonResponse(
        { error: 'Target URL must be an official HTTPS NASA Earthdata / ASF DAAC endpoint.' },
        403,
        cors,
      );
    }
    const parsedRange = parseValidByteRange(body.range ?? null);
    if (!parsedRange) {
      return jsonResponse(
        { error: `Valid bounded Range header required (bytes=start-end, max ${MAX_PROXY_RANGE_BYTES} bytes).` },
        400,
        cors,
      );
    }
    if (!env.NASA_EARTHDATA_TOKEN) {
      return jsonResponse(
        {
          error: 'Shared NASA Earthdata proxy is not active on this Worker deployment.',
          hint: 'Use Bring Your Own Credentials mode in Tab 2 to stream live NASA Earthdata granules in browser RAM, or replay all 48 benchmark sites without credentials from Zenodo (https://doi.org/10.5281/zenodo.25704963).',
        },
        503,
        cors,
      );
    }

    // Stream upstream byte range directly without buffering unbounded memory
    const upstream = await fetch(body.targetUrl, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${env.NASA_EARTHDATA_TOKEN}`,
        Range: `bytes=${parsedRange.start}-${parsedRange.end}`,
      },
    });
    const respHeaders = new Headers(cors);
    respHeaders.set('Content-Type', upstream.headers.get('Content-Type') ?? 'application/octet-stream');
    const cr = upstream.headers.get('Content-Range');
    if (cr) respHeaders.set('Content-Range', cr);
    return new Response(upstream.body, {
      status: upstream.status,
      headers: respHeaders,
    });
  }

  if (path === '/api/v1/contributions' && request.method === 'GET') {
    if (!env.DB) {
      return jsonResponse({ contributions: [], total: 0, storageMode: 'local_preview' }, 200, cors);
    }
    const rows = await env.DB.prepare(
      'SELECT id, created_at, region_name, bbox_json, utm_crs, credential_mode, plugins_used_json, bounds_audit_json, metrics_json, github_commit_url, contributor_label FROM community_contributions ORDER BY created_at DESC LIMIT 50',
    ).all();
    return jsonResponse({ contributions: rows.results, total: rows.results.length }, 200, cors);
  }

  if (path === '/api/v1/contributions' && request.method === 'POST') {
    const rawText = await request.text();
    if (rawText.length > MAX_CONTRIBUTION_BYTES) {
      return jsonResponse({ error: 'Contribution payload exceeds 1.5 MB summary limit.' }, 413, cors);
    }
    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return jsonResponse({ error: 'Invalid JSON body.' }, 400, cors);
    }
    const leakKey = hasCredentialLeak(payload);
    if (leakKey) {
      return jsonResponse(
        { error: `Rejected payload containing credential-like key "${leakKey}". Never submit credentials.` },
        400,
        cors,
      );
    }

    const regionName = String(payload.region_name ?? '').trim().slice(0, 120);
    const credMode = String(payload.credential_mode ?? '');
    const manifestValidation = validateGeoPluginManifestObject(payload.manifest);
    if (!regionName) {
      return jsonResponse({ error: 'Missing required region_name.' }, 400, cors);
    }
    if (!manifestValidation.valid || !manifestValidation.manifest) {
      return jsonResponse(
        {
          error: 'Invalid or incomplete .geoplugin.json manifest.',
          details: manifestValidation.errors,
        },
        400,
        cors,
      );
    }
    const manifest = manifestValidation.manifest;
    if (!['shared_nasa_test', 'byok_opt_in', 'zero_account_opt_in'].includes(credMode)) {
      return jsonResponse({ error: 'Invalid credential_mode for community contribution.' }, 400, cors);
    }

    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const regionSlug = regionName.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 32) || 'region';
    const contributorLabel = String(payload.contributor_label ?? 'Anonymous Community User').trim().slice(0, 80);

    if (env.DB) {
      await env.DB.prepare(
        `INSERT INTO community_contributions
         (id, created_at, region_name, bbox_json, utm_crs, credential_mode, plugins_used_json, manifest_json, bounds_audit_json, metrics_json, artifact_preview_json, contributor_label)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
        .bind(
          id,
          createdAt,
          regionName,
          JSON.stringify(payload.bbox ?? []),
          manifest.grid_crs,
          credMode,
          JSON.stringify(payload.plugins_used ?? []),
          JSON.stringify(manifest),
          JSON.stringify(payload.bounds_audit ?? {}),
          JSON.stringify(payload.metrics ?? {}),
          JSON.stringify(payload.artifact_preview ?? null),
          contributorLabel,
        )
        .run();
    }

    if (env.GITHUB_PAT) {
      const ghJob = commitContributionToGitHub(env, id, regionSlug, {
        id,
        created_at: createdAt,
        region_name: regionName,
        credential_mode: credMode,
        contributor_label: contributorLabel,
        manifest,
        bounds_audit: payload.bounds_audit ?? {},
        metrics: payload.metrics ?? {},
      }).then(async (commitUrl) => {
        if (commitUrl && env.DB) {
          await env.DB.prepare('UPDATE community_contributions SET github_commit_url = ? WHERE id = ?')
            .bind(commitUrl, id)
            .run();
        }
      });
      if (ctx) ctx.waitUntil(ghJob);
      else await ghJob;
    }

    return jsonResponse(
      {
        ok: true,
        id,
        created_at: createdAt,
        storedInD1: Boolean(env.DB),
        githubSyncQueued: Boolean(env.GITHUB_PAT),
      },
      201,
      cors,
    );
  }

  if (path === '/api/v1/letter/signatures' && request.method === 'GET') {
    if (!env.DB) {
      return jsonResponse({ total_count: 1, public_signatories: [], storageMode: 'local_preview' }, 200, cors);
    }
    const cntRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM letter_signatures').first<{ cnt: number }>();
    const pubRows = await env.DB.prepare(
      'SELECT id, created_at, full_name, role_background, organization_or_district, country, comment FROM letter_signatures WHERE display_publicly = 1 ORDER BY created_at DESC LIMIT 100',
    ).all();
    return jsonResponse(
      {
        total_count: Number(cntRow?.cnt ?? 0),
        public_signatories: pubRows.results,
      },
      200,
      cors,
    );
  }

  if (path === '/api/v1/letter/sign' && request.method === 'POST') {
    const body = (await request.json().catch(() => null)) as {
      full_name?: string;
      role_background?: string;
      organization_or_district?: string;
      country?: string;
      comment?: string;
      display_publicly?: boolean;
      honeypot?: string;
    } | null;
    if (!body) return jsonResponse({ error: 'Invalid JSON body.' }, 400, cors);
    if (body.honeypot && body.honeypot.trim().length > 0) {
      return jsonResponse({ ok: true, ignored: true }, 200, cors);
    }

    const fullName = String(body.full_name ?? '').trim().slice(0, 100);
    const roleBg = String(body.role_background ?? 'Citizen / Community Member').trim().slice(0, 80);
    const org = String(body.organization_or_district ?? '').trim().slice(0, 120);
    const country = String(body.country ?? '').trim().slice(0, 80);
    const comment = String(body.comment ?? '').trim().slice(0, 400);
    const displayPublicly = body.display_publicly !== false ? 1 : 0;

    if (fullName.length < 2 || country.length < 2) {
      return jsonResponse({ error: 'Please provide your name and country to sign the Open Letter.' }, 400, cors);
    }

    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const clientIp = request.headers.get('CF-Connecting-IP') ?? 'local';
    const ipHash = (await sha256Hex(`${clientIp}:${fullName.toLowerCase()}`)).slice(0, 24);

    if (env.DB) {
      await env.DB.prepare(
        `INSERT INTO letter_signatures
         (id, created_at, full_name, role_background, organization_or_district, country, comment, display_publicly, ip_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
        .bind(id, createdAt, fullName, roleBg, org || 'Independent', country, comment, displayPublicly, ipHash)
        .run();
    }

    return jsonResponse(
      {
        ok: true,
        id,
        created_at: createdAt,
        display_publicly: displayPublicly === 1,
      },
      201,
      cors,
    );
  }

  return jsonResponse({ error: 'API route not found.' }, 404, cors);
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContextLike): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return handleApiRequest(request, env, ctx);
    }
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('GeoPlugin Explorer Worker active. Static assets not bound.', { status: 200 });
  },
};
