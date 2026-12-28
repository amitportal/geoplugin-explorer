// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * HTML escaping and URL validation helpers for user- and API-supplied strings
 * rendered into DOM templates.
 *
 * Author: Amit Kumar <k.a.m.i.t@protonmail.com>
 */

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => HTML_ESCAPE_MAP[ch] ?? ch);
}

export function safeGithubCommitUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.hostname.toLowerCase() !== 'github.com') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}
