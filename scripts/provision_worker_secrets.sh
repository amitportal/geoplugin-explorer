#!/usr/bin/env bash
# SPDX-License-Identifier: AGPL-3.0-or-later
# Non-printing local helper for the repository owner to provision Cloudflare Worker secrets
# (`NASA_EARTHDATA_TOKEN` and `GITHUB_PAT`) without ever exposing credentials to logs or AI tools.
#
# Usage (run directly in your terminal after creating the remote D1 DB and deploying):
#   ./scripts/provision_worker_secrets.sh
#
# Author: Amit Kumar <k.a.m.i.t@protonmail.com>

set -euo pipefail
set +x

echo "=== GeoPlugin Explorer Cloudflare Worker Secret Provisioner ==="
echo "Secrets are read silently and piped directly into 'npx wrangler secret put'."
echo "Nothing is printed to stdout, logs, or version-controlled files."
echo ""

npx wrangler whoami >/dev/null

read -rsp "Enter NASA Earthdata Bearer Token (for shared test-case proxy, leave blank to skip): " NASA_TOK
echo ""
if [[ -n "${NASA_TOK}" ]]; then
  printf '%s' "${NASA_TOK}" | npx wrangler secret put NASA_EARTHDATA_TOKEN
  unset NASA_TOK
  echo "Provisioned NASA_EARTHDATA_TOKEN."
else
  echo "Skipped NASA_EARTHDATA_TOKEN."
fi

read -rsp "Enter fine-grained GitHub PAT (contents:write on amitportal/geoplugin-explorer, leave blank to skip): " GH_TOK
echo ""
if [[ -n "${GH_TOK}" ]]; then
  printf '%s' "${GH_TOK}" | npx wrangler secret put GITHUB_PAT
  unset GH_TOK
  echo "Provisioned GITHUB_PAT."
else
  echo "Skipped GITHUB_PAT."
fi

echo "Done. Verify active secret names (values stay hidden) with: npx wrangler secret list"
