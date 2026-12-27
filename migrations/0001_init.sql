-- SPDX-License-Identifier: AGPL-3.0-or-later
-- Cloudflare D1 Schema for GeoPlugin & NISAR-TESSERA Explorer
-- Author: Amit Kumar <k.a.m.i.t@protonmail.com>

CREATE TABLE IF NOT EXISTS community_contributions (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  region_name TEXT NOT NULL,
  bbox_json TEXT NOT NULL,
  utm_crs TEXT NOT NULL,
  credential_mode TEXT NOT NULL CHECK (credential_mode IN ('shared_nasa_test', 'byok_opt_in', 'zero_account_opt_in')),
  plugins_used_json TEXT NOT NULL,
  manifest_json TEXT NOT NULL,
  bounds_audit_json TEXT NOT NULL,
  metrics_json TEXT NOT NULL,
  artifact_preview_json TEXT,
  github_commit_url TEXT,
  contributor_label TEXT NOT NULL DEFAULT 'Anonymous Community User'
);

CREATE INDEX IF NOT EXISTS idx_contributions_created_at
  ON community_contributions (created_at DESC);

CREATE TABLE IF NOT EXISTS letter_signatures (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role_background TEXT NOT NULL,
  organization_or_district TEXT NOT NULL,
  country TEXT NOT NULL,
  comment TEXT NOT NULL DEFAULT '',
  display_publicly INTEGER NOT NULL DEFAULT 1,
  ip_hash TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_letter_signatures_created_at
  ON letter_signatures (created_at DESC);
