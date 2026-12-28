#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Export the GeoPlugin & NISAR-TESSERA Marimo WASM notebook with auto-run enabled by default.

Author: Amit Kumar <k.a.m.i.t@protonmail.com>
License: AGPL-3.0-or-later

Why this wrapper exists:
In Marimo 0.26.x, `marimo export html-wasm --mode edit` deep-copies `DEFAULT_CONFIG`,
where `runtime.auto_instantiate` is `False`. When embedded in App View (`?view-as=present`)
so visitors can explore interactively while still being able to toggle and edit Python code,
`auto_instantiate: false` leaves every cell stale on startup — showing a blank page until
the visitor discovers and clicks the "Run all stale cells" play button.

This build script:
  1. Verifies the notebook with `marimo check` and `marimo check --select MW` (WASM rules).
  2. Syncs all rendered public diagrams and GIF animations from `public/media/` into
     `notebooks/public/media/` so the WASM export bundles them cleanly.
  3. Exports `notebooks/explore_geoplugin_embeddings.py` to `public/marimo-explorer` in
     editable WASM mode (`--mode edit --no-show-code`).
  4. Structurally enables `runtime.auto_instantiate = true` and `runtime.on_cell_change = "autorun"`
     in `window.__MARIMO_MOUNT_CONFIG__.config`, `window.__MARIMO_MOUNT_CONFIG__.configOverrides`,
     and `<marimo-user-config>` so every cell auto-runs on startup and on every edit.
  5. Verifies the exported `index.html` guarantees zero `auto_instantiate: false` leftovers.
"""

from __future__ import annotations

import html
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
NOTEBOOK_PATH = REPO_ROOT / "notebooks" / "explore_geoplugin_embeddings.py"
PUB_MEDIA_DIR = REPO_ROOT / "public" / "media"
NB_MEDIA_DIR = REPO_ROOT / "notebooks" / "public" / "media"
PUB_FONTS_DIR = REPO_ROOT / "public" / "fonts"
NB_FONTS_DIR = REPO_ROOT / "notebooks" / "public" / "fonts"
OUT_DIR = REPO_ROOT / "public" / "marimo-explorer"


def _run(cmd: list[str]) -> None:
    print("+", " ".join(cmd), flush=True)
    subprocess.run(cmd, cwd=REPO_ROOT, check=True)


def _sync_media_to_notebook_public() -> int:
    NB_MEDIA_DIR.mkdir(parents=True, exist_ok=True)
    copied = 0
    if PUB_MEDIA_DIR.is_dir():
        for src in sorted(PUB_MEDIA_DIR.iterdir()):
            if src.is_file() and src.suffix.lower() in {".png", ".gif", ".svg", ".webp"}:
                shutil.copy2(src, NB_MEDIA_DIR / src.name)
                copied += 1
    if PUB_FONTS_DIR.is_dir():
        NB_FONTS_DIR.mkdir(parents=True, exist_ok=True)
        for src in sorted(PUB_FONTS_DIR.iterdir()):
            if src.is_file() and src.suffix.lower() in {".woff2", ".txt"}:
                shutil.copy2(src, NB_FONTS_DIR / src.name)
    return copied


def _enable_autorun_in_wasm_html(index_html: Path) -> None:
    raw = index_html.read_text(encoding="utf-8")

    # 1. Patch <marimo-user-config data-config="...">
    user_cfg_re = re.compile(r'(<marimo-user-config\s+data-config=")([^"]+)(")', re.DOTALL)
    m_uc = user_cfg_re.search(raw)
    if not m_uc:
        raise RuntimeError("Could not locate <marimo-user-config> in exported Marimo index.html")
    uc_obj = json.loads(html.unescape(m_uc.group(2)))
    uc_obj.setdefault("runtime", {})["auto_instantiate"] = True
    uc_obj["runtime"]["on_cell_change"] = "autorun"
    uc_obj["runtime"]["reactive_tests"] = False
    patched_uc_attr = html.escape(json.dumps(uc_obj), quote=True)
    raw = raw[: m_uc.start(2)] + patched_uc_attr + raw[m_uc.end(2) :]

    # 2. Patch Object.defineProperty(window, "__MARIMO_MOUNT_CONFIG__", { value: Object.freeze({ ... }) })
    marker = 'Object.defineProperty(window, "__MARIMO_MOUNT_CONFIG__", {'
    idx_marker = raw.find(marker)
    if idx_marker < 0:
        raise RuntimeError("Could not locate window.__MARIMO_MOUNT_CONFIG__ in exported Marimo index.html")
    idx_freeze = raw.find("Object.freeze(", idx_marker)
    if idx_freeze < 0:
        raise RuntimeError("Could not locate Object.freeze( inside __MARIMO_MOUNT_CONFIG__")
    json_start = raw.find("{", idx_freeze)
    if json_start < 0:
        raise RuntimeError("Could not locate opening brace of __MARIMO_MOUNT_CONFIG__ JSON")

    decoder = json.JSONDecoder()
    mount_obj, rel_end = decoder.raw_decode(raw[json_start:])
    json_end = json_start + rel_end

    mount_obj.setdefault("config", {}).setdefault("runtime", {})["auto_instantiate"] = True
    mount_obj["config"]["runtime"]["on_cell_change"] = "autorun"
    mount_obj["config"]["runtime"]["reactive_tests"] = False
    mount_obj.setdefault("configOverrides", {}).setdefault("runtime", {})["auto_instantiate"] = True
    mount_obj["configOverrides"]["runtime"]["on_cell_change"] = "autorun"
    mount_obj["configOverrides"]["runtime"]["reactive_tests"] = False

    patched_mount_json = json.dumps(mount_obj)
    raw = raw[:json_start] + patched_mount_json + raw[json_end:]

    # 3. Inject self-hosted Devanagari webfont + responsive mobile chart CSS
    if "geoplugin-devanagari-font" not in raw:
        font_snippet = (
            '    <link rel="preload" href="./public/fonts/NotoSansDevanagari-devanagari.woff2" as="font" type="font/woff2" crossorigin />\n'
            '    <link rel="preconnect" href="https://fonts.googleapis.com" />\n'
            '    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n'
            '    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap" />\n'
            '    <style id="geoplugin-devanagari-font">\n'
            '      @font-face {\n'
            '        font-family: "Noto Sans Devanagari";\n'
            '        font-style: normal;\n'
            '        font-weight: 100 900;\n'
            '        font-display: block;\n'
            '        src: url("./public/fonts/NotoSansDevanagari-devanagari.woff2") format("woff2");\n'
            '        unicode-range: U+0900-097F, U+1CD0-1CF4, U+1CF7-1CF9, U+200C-200D, U+20A8, U+20B9, U+20F0, U+25CC, U+A830-A839, U+A8E0-A8FF, U+11B00-11B0A;\n'
            '      }\n'
            '      :root, :host {\n'
            '        --marimo-text-font: "Noto Sans Devanagari", "PT Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;\n'
            '        --marimo-heading-font: "Noto Sans Devanagari", "Lora", Georgia, serif;\n'
            '        --marimo-monospace-font: "Noto Sans Devanagari", "Fira Mono", ui-monospace, monospace;\n'
            '        --font-sans: "Noto Sans Devanagari", "PT Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;\n'
            '        --default-font-family: "Noto Sans Devanagari", "PT Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;\n'
            '      }\n'
            '      body, button, input, select, textarea { font-family: var(--marimo-text-font); }\n'
            '      .vega-embed, .marimo-output { max-width: 100%; overflow-x: auto; -webkit-overflow-scrolling: touch; }\n'
            '      .vega-embed canvas, .vega-embed svg { max-width: 100%; height: auto; }\n'
            '    </style>\n'
            '  </head>'
        )
        if "</head>" not in raw:
            raise RuntimeError("Could not locate </head> in exported Marimo index.html")
        raw = raw.replace("</head>", font_snippet, 1)

    # 4. Verification guard: zero auto_instantiate: false anywhere in exported HTML
    if '"auto_instantiate": false' in raw or "&quot;auto_instantiate&quot;: false" in raw:
        raise RuntimeError("Verification failed: auto_instantiate: false still present in exported index.html")

    index_html.write_text(raw, encoding="utf-8")


def main() -> int:
    _run([sys.executable, "-m", "marimo", "check", str(NOTEBOOK_PATH)])
    _run([sys.executable, "-m", "marimo", "check", str(NOTEBOOK_PATH), "--select", "MW"])

    n_media = _sync_media_to_notebook_public()
    print(f"Synced {n_media} visual/animation files into {NB_MEDIA_DIR.relative_to(REPO_ROOT)}.")

    _run(
        [
            sys.executable,
            "-m",
            "marimo",
            "export",
            "html-wasm",
            "--no-sandbox",
            str(NOTEBOOK_PATH),
            "-o",
            str(OUT_DIR),
            "--mode",
            "edit",
            "--no-show-code",
            "-f",
        ]
    )

    index_html = OUT_DIR / "index.html"
    _enable_autorun_in_wasm_html(index_html)

    # Remove Marimo's bundled internal assistant prompt file if copied into static export
    extra_claude_md = OUT_DIR / "CLAUDE.md"
    if extra_claude_md.is_file():
        extra_claude_md.unlink()

    exported_media = sorted((OUT_DIR / "public" / "media").glob("*")) if (OUT_DIR / "public" / "media").is_dir() else []
    print(
        json.dumps(
            {
                "output_html": str(index_html.relative_to(REPO_ROOT)),
                "auto_instantiate": True,
                "on_cell_change": "autorun",
                "bundled_media_count": len(exported_media),
            },
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
