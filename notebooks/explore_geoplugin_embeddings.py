# /// script
# requires-python = ">=3.11"
# dependencies = [
#     "marimo>=0.11.0",
#     "numpy>=1.26.0",
#     "pandas>=2.2.0",
#     "altair>=5.4.0",
#     "scikit-learn>=1.5.0",
#     "matplotlib>=3.9.0",
# ]
# ///
# SPDX-License-Identifier: AGPL-3.0-or-later
"""GeoPlugin & NISAR-TESSERA High-Dimensional Embedding Explorer (WASM-Compatible Marimo App).

Author: Amit Kumar <k.a.m.i.t@protonmail.com>
License: AGPL-3.0-or-later

Runs 100% locally in the browser via WebAssembly (Pyodide) or via `uv run marimo edit`.
Supports deep-linked scenario URLs (?scenario=monsoon_0s2&color_by=channel&channel=alos_rvi_l),
hidden code by default with full browser-side editing and re-execution, interactive filtering
of added physical and human-activity numbers by stream, site ICC band, and value percentile,
plus live spatially grouped (GroupKFold) verification comparing frozen TESSERA vs +GeoPlugin.
"""

import marimo

__generated_with = "0.26.1"
app = marimo.App(width="full", app_title="GeoPlugin & TESSERA High-Dimensional Embedding Explorer")


@app.cell(hide_code=True)
def _():
    import io
    import json
    from pathlib import Path
    from urllib.request import urlopen

    import altair as alt
    import marimo as mo
    import matplotlib.pyplot as plt
    import numpy as np
    import pandas as pd
    from sklearn.decomposition import PCA
    from sklearn.linear_model import LogisticRegression, Ridge
    from sklearn.manifold import TSNE
    from sklearn.metrics import f1_score, r2_score, root_mean_squared_error
    from sklearn.model_selection import GroupKFold
    from sklearn.preprocessing import StandardScaler

    return (
        GroupKFold,
        LogisticRegression,
        PCA,
        Path,
        Ridge,
        StandardScaler,
        TSNE,
        alt,
        f1_score,
        io,
        json,
        mo,
        np,
        pd,
        plt,
        r2_score,
        root_mean_squared_error,
        urlopen,
    )


@app.cell(hide_code=True)
def _(np):
    CHANNEL_DESCRIPTIONS: dict[str, tuple[str, str]] = {
        # Landsat Thermal 10D
        "lst_k_mean_norm": ("Landsat Thermal", "Annual mean surface temperature (Kelvin norm; regional gradient, high site ICC)"),
        "lst_k_p90_norm": ("Landsat Thermal", "90th-percentile peak surface temperature (hot season thermal offset)"),
        "lst_k_iqr_norm": ("Landsat Thermal", "Seasonal thermal spread (IQR across clear Landsat passes)"),
        "lst_local_anom_mean": ("Landsat Thermal", "210 m local cooling/warming anomaly (evaporative cooling; near-zero ICC)"),
        "lst_local_anom_p90": ("Landsat Thermal", "90th-percentile 210 m local thermal contrast vs immediate surroundings"),
        "emis_b10_mean_norm": ("Landsat Thermal", "Mean Band-10 surface emissivity (distinguishes bare soil, urban, water)"),
        "emis_b10_std_norm": ("Landsat Thermal", "Seasonal emissivity variation across clear-sky observations"),
        "lst_unc_k_mean_norm": ("Landsat Thermal", "Mean Landsat Collection-2 thermal retrieval uncertainty"),
        "clear_obs_frac": ("Landsat Thermal", "Fraction of clear-sky thermal observations (4-neighbor cloud masked)"),
        "has_valid_thermal_flag": ("Landsat Thermal", "Binary validity indicator for clear Landsat thermal observations"),
        # Terrain Morph 8D
        "slope_deg_norm": ("Terrain Morphology", "Centred float64 Copernicus GLO-30 terrain slope magnitude"),
        "aspect_sin": ("Terrain Morphology", "Smooth-tapered east-west slope orientation (sin aspect)"),
        "aspect_cos": ("Terrain Morphology", "Smooth-tapered north-south slope orientation (cos aspect)"),
        "tpi_50m_norm": ("Terrain Morphology", "50 m micro-topographic position index (local bunds, ridges, depressions)"),
        "tpi_300m_norm": ("Terrain Morphology", "300 m hillslope / valley position index"),
        "tpi_1000m_norm": ("Terrain Morphology", "1,000 m watershed / basin relief position index"),
        "tri_norm": ("Terrain Morphology", "Terrain ruggedness index (local 30 m elevation roughness)"),
        "twi_proxy_norm": ("Terrain Morphology", "Topographic wetness proxy (drainage accumulation & low-lying moisture)"),
        # OSM Traffic & Roads 8D
        "road_presence_10m": ("OSM Traffic & Roads", "Exact 10 m rasterized OpenStreetMap road corridor indicator"),
        "traffic_cap_density_50m": ("OSM Traffic & Roads", "50 m road capacity density (immediate street/settlement fabric)"),
        "traffic_cap_density_250m": ("OSM Traffic & Roads", "250 m neighborhood road capacity density"),
        "traffic_cap_density_1000m": ("OSM Traffic & Roads", "1,010 m urban / peri-urban transport density"),
        "log_dist_major_arterial_norm": ("OSM Traffic & Roads", "Log distance to nearest major arterial road (capped at 5 km)"),
        "intersection_density_250m": ("OSM Traffic & Roads", "250 m street intersection density (urban morphology)"),
        "rail_corridor_density_250m": ("OSM Traffic & Roads", "250 m rail corridor density"),
        "network_query_valid_flag": ("OSM Traffic & Roads", "Validity flag confirming successful OSM road/rail rasterization"),
        # ALOS PALSAR 6D
        "alos_hh_db_norm": ("ALOS PALSAR L-Band", "25 m L-band HH backscatter (penetrates clouds & upper canopy; 2021 mosaic)"),
        "alos_hv_db_norm": ("ALOS PALSAR L-Band", "25 m L-band HV cross-pol backscatter (volume scattering from woody biomass)"),
        "alos_rvi_l": ("ALOS PALSAR L-Band", "L-band Radar Vegetation Index 4*HV/(HH+HV) (canopy volume structure)"),
        "alos_hh_minus_hv_norm": ("ALOS PALSAR L-Band", "HH minus HV polarization ratio (surface vs volume bounce)"),
        "alos_local_anom_210m": ("ALOS PALSAR L-Band", "210 m local L-band backscatter contrast"),
        "valid_alos_flag": ("ALOS PALSAR L-Band", "Validity indicator for ALOS PALSAR coverage"),
        # NISAR Stats 12D
        "co_db_n_mean": ("NISAR L-Band Backscatter", "2026 NISAR HHHH mean backscatter (sensitive to 5 cm soil dielectric moisture)"),
        "co_db_n_std": ("NISAR L-Band Backscatter", "2026 NISAR HHHH temporal std across repeat 12-day passes"),
        "cross_db_n_mean": ("NISAR L-Band Backscatter", "2026 NISAR HVHV mean cross-pol bounce (crop & forest volume)"),
        "cross_db_n_std": ("NISAR L-Band Backscatter", "2026 NISAR HVHV temporal std across seasons"),
        "rvi_l_mean": ("NISAR L-Band Backscatter", "Mean L-band Radar Vegetation Index across 2026 passes"),
        "rvi_l_std": ("NISAR L-Band Backscatter", "Seasonal vegetation-index spread across 2026 passes"),
        "rtc_n_mean": ("NISAR L-Band Backscatter", "Radiometric terrain correction factor log2(sigma0/gamma0)"),
        "split_db_n_mean": ("NISAR L-Band Backscatter", "Dual-frequency split-spectrum shift (freqA - freqB)"),
        "coh_median": ("NISAR GUNW Coherence", "Median 12-to-36-day interferometric stillness (high on bare/built, low on active crops)"),
        "coh_iqr": ("NISAR GUNW Coherence", "Interquartile spread of 12-to-36-day ground coherence"),
        "coh_min": ("NISAR GUNW Coherence", "Sharpest coherence drop (ploughing, flooding, or harvest event)"),
        "coh_valid_frac": ("NISAR GUNW Coherence", "Fraction of valid interferometric coherence pairs"),
        # Causal Meteorology 8D
        "log1p_rain_prev_24h": ("Causal Meteorology (No GWETTOP)", "Pre-overpass 24 h accumulated rainfall (NASA POWER MERRA-2)"),
        "log1p_rain_prev_72h": ("Causal Meteorology (No GWETTOP)", "Pre-overpass 72 h accumulated rainfall"),
        "log1p_rain_prev_7d": ("Causal Meteorology (No GWETTOP)", "Pre-overpass 7-day accumulated rainfall"),
        "log1p_rain_prev_30d": ("Causal Meteorology (No GWETTOP)", "Pre-overpass 30-day antecedent rainfall"),
        "t2m_overpass_norm": ("Causal Meteorology (No GWETTOP)", "2 m air temperature immediately before overpass (< floor(t_utc))"),
        "vpd_overpass_norm": ("Causal Meteorology (No GWETTOP)", "Vapor pressure deficit immediately before overpass (evaporative drying)"),
        "vpd_prev_7d_mean_norm": ("Causal Meteorology (No GWETTOP)", "7-day mean vapor pressure deficit before overpass"),
        "gwettop_overpass": ("MERRA-2 GWETTOP (Toggleable)", "Modeled MERRA-2 top-layer wetness (toggle off to reproduce D5 NoGWETTOP check)"),
        # Causal Landsat 3D
        "lst_causal_k_norm": ("Causal Landsat Thermal", "Pre-overpass Landsat thermal surface temperature"),
        "lst_causal_lag_norm": ("Causal Landsat Thermal", "Time lag since latest pre-overpass clear Landsat acquisition"),
        "lst_causal_valid": ("Causal Landsat Thermal", "Validity flag (0 on 23/164 cloudy USCRN overpasses)"),
    }

    SCENARIO_SPECS: dict[str, dict] = {
        "monsoon_0s2": {
            "label": "Monsoon Cloud Blackout (0-S2, All-Weather 22D — P2.1 / P5.2)",
            "dataset": "india_monsoon",
            "default_streams": ["Terrain Morphology", "OSM Traffic & Roads", "ALOS PALSAR L-Band"],
            "default_channel": "alos_rvi_l",
            "summary": "Optical Sentinel-2 is removed (June-October clouds). Filter Terrain, OSM Traffic, and ALOS L-Band numbers to see how non-optical physics restores class structure across 6 Indian landscapes.",
        },
        "worldcover_2bs": {
            "label": "Full-Year Land Cover (TESSERA 2B-S + ZeroAccount_Fine_32D — P6.3)",
            "dataset": "india_wc",
            "default_streams": ["Landsat Thermal", "Terrain Morphology", "OSM Traffic & Roads", "ALOS PALSAR L-Band"],
            "default_channel": "twi_proxy_norm",
            "summary": "Full 32-D zero-account physical and activity stack beside lightweight TESSERA 2B-S. Compare unprojected vs ChannelICCProjector and toggle individual sensor streams.",
        },
        "thermal_icc": {
            "label": "Thermal Cooling vs Regional Heat (Landsat_Thermal_10D & ICC Audit — P4.3)",
            "dataset": "india_wc",
            "default_streams": ["Landsat Thermal"],
            "default_channel": "lst_local_anom_mean",
            "summary": "Isolates the 10 Landsat thermal channels so you can contrast high-ICC regional Kelvin offsets (lst_k_mean_norm, centred) against near-zero-ICC 210 m local cooling anomalies (lst_local_anom_mean, kept direct).",
        },
        "canopy_terrain": {
            "label": "Forest Structure & Relief (Terrain_Morph_8D + ALOS L-Band — P2.3 Drivers)",
            "dataset": "india_wc",
            "default_streams": ["Terrain Morphology", "ALOS PALSAR L-Band"],
            "default_channel": "slope_deg_norm",
            "summary": "Focuses on the 14 terrain morphology and L-band structural channels that drive forest canopy-height separation across slopes and biomass gradients.",
        },
        "jrc_water": {
            "label": "Surface Water Regimes (JRC GSW v1.5 1984-2024, 32D — P6.1 / P6.2)",
            "dataset": "india_jrc",
            "default_streams": ["Landsat Thermal", "Terrain Morphology", "OSM Traffic & Roads", "ALOS PALSAR L-Band"],
            "default_channel": "alos_hh_db_norm",
            "summary": "Permanent Water vs Seasonal Water vs Dry Land across 6 Indian landscapes. Inspect why within-tile centring helps water transfer while missing 6-test Holm in the full 48-site study.",
        },
        "uscrn_soil": {
            "label": "Retrospective 5 cm Topsoil Moisture (12 USCRN Stations, 164 Passes — H2.3 / P2.4)",
            "dataset": "uscrn",
            "default_streams": [
                "NISAR L-Band Backscatter",
                "NISAR GUNW Coherence",
                "Terrain Morphology",
                "Causal Meteorology (No GWETTOP)",
                "MERRA-2 GWETTOP (Toggleable)",
                "Causal Landsat Thermal",
            ],
            "default_channel": "co_db_n_mean",
            "summary": "Real 2026 NOAA USCRN 5 cm volumetric water content across 12 stations (164 unfrozen overpasses). Toggle NISAR backscatter, GUNW coherence, rainfall, and MERRA-2 GWETTOP live.",
        },
        "uscrn_no_gwettop": {
            "label": "5 cm Soil Moisture Without Modeled GWETTOP (D5 Sensitivity Ablation)",
            "dataset": "uscrn",
            "default_streams": [
                "NISAR L-Band Backscatter",
                "NISAR GUNW Coherence",
                "Terrain Morphology",
                "Causal Meteorology (No GWETTOP)",
                "Causal Landsat Thermal",
            ],
            "default_channel": "log1p_rain_prev_72h",
            "summary": "Drops modeled MERRA-2 GWETTOP so only real 2026 NISAR L-band statistics, terrain, causal rainfall/VPD, and Landsat thermal remain.",
        },
    }

    def channel_stream(name: str) -> str:
        return CHANNEL_DESCRIPTIONS.get(name, ("Custom Stream", "Uploaded numeric feature"))[0]

    def channel_desc(name: str) -> str:
        return CHANNEL_DESCRIPTIONS.get(name, ("Custom Stream", "Uploaded numeric feature"))[1]

    def compute_channel_icc_and_project(
        features: np.ndarray,
        site_ids: np.ndarray,
        uniform_mask: np.ndarray,
        icc_threshold: float = 0.50,
    ) -> tuple[np.ndarray, np.ndarray, list[int]]:
        """Label-blind per-channel site ICC audit & ChannelICCProjector orthogonal tile centring."""
        x64 = np.asarray(features, dtype=np.float64)
        if x64.shape[1] == 0:
            return x64.copy(), np.zeros(0, dtype=np.float64), []
        sites = np.asarray(site_ids)
        u_mask = np.asarray(uniform_mask) > 0
        uniq_sites = np.unique(sites)

        site_means = []
        within_vars = []
        for s in uniq_sites:
            m = (sites == s) & u_mask
            if int(m.sum()) < 2:
                m = sites == s
            sub = x64[m]
            if len(sub) >= 2:
                site_means.append(np.mean(sub, axis=0))
                within_vars.append(np.var(sub, axis=0, ddof=1))

        if len(site_means) < 2:
            icc = np.zeros(x64.shape[1], dtype=np.float64)
            return x64.copy(), icc, []

        var_between = np.var(np.stack(site_means, axis=0), axis=0, ddof=1)
        var_within = np.mean(np.stack(within_vars, axis=0), axis=0)
        tot = var_between + var_within
        icc = np.clip(np.where(tot > 1e-12, var_between / np.maximum(tot, 1e-12), 0.0), 0.0, 1.0)

        flagged = [int(i) for i in np.where(icc >= float(icc_threshold))[0]]
        projected = x64.copy()
        if flagged:
            for s in uniq_sites:
                m_all = sites == s
                m_ref = m_all & u_mask
                if int(m_ref.sum()) < 2:
                    m_ref = m_all
                ref_mean = np.mean(x64[m_ref][:, flagged], axis=0)
                projected[np.ix_(m_all, flagged)] = x64[np.ix_(m_all, flagged)] - ref_mean
        return projected, icc, flagged

    def filter_channel_indices(
        ch_names: list[str],
        icc_vals: np.ndarray,
        selected_streams: list[str],
        icc_band: str,
        icc_threshold: float,
    ) -> list[int]:
        """Select added-number channel indices matching active streams and ICC band."""
        stream_set = set(selected_streams)
        keep: list[int] = []
        for idx, cname in enumerate(ch_names):
            if stream_set and channel_stream(cname) not in stream_set:
                continue
            val = float(icc_vals[idx]) if idx < len(icc_vals) else 0.0
            if icc_band == "low_icc" and val >= float(icc_threshold):
                continue
            if icc_band == "high_icc" and val < float(icc_threshold):
                continue
            keep.append(idx)
        return keep

    return (
        CHANNEL_DESCRIPTIONS,
        SCENARIO_SPECS,
        channel_desc,
        channel_stream,
        compute_channel_icc_and_project,
        filter_channel_indices,
    )


@app.cell(hide_code=True)
def _(GroupKFold, LogisticRegression, Ridge, StandardScaler, f1_score, np, r2_score, root_mean_squared_error):
    def evaluate_dual_block_probe(
        z_host: np.ndarray,
        s_plugin: np.ndarray,
        targets: np.ndarray,
        groups: np.ndarray,
        *,
        task: str = "classification",
        tau: float = 1.0,
    ) -> dict:
        """Spatially grouped leak-free evaluation comparing frozen host vs host + selected plugin channels."""
        z64 = np.asarray(z_host, dtype=np.float64)
        s64 = np.asarray(s_plugin, dtype=np.float64)
        g_arr = np.asarray(groups)
        uniq_g = np.unique(g_arr)
        n_groups = int(len(uniq_g))
        if n_groups < 2 or s64.shape[1] == 0:
            return {
                "metric_name": "Spatial-CV Macro-F1" if task == "classification" else "LOSO RMSE m^3/m^3",
                "base_score": float("nan"),
                "fused_score": float("nan"),
                "delta": 0.0,
                "sites_improved": 0,
                "n_sites": n_groups,
                "plugin_importance": np.zeros(s64.shape[1], dtype=np.float64),
                "oof_base": np.empty(0),
                "oof_fused": np.empty(0),
                "note": "Select at least 2 sites/stations and 1 added plugin channel to run GroupKFold.",
            }

        n_splits = min(n_groups, 6 if task == "classification" else n_groups)
        gkf = GroupKFold(n_splits=max(2, n_splits))

        oof_base = np.empty(len(targets), dtype=targets.dtype if task == "classification" else np.float64)
        oof_fused = np.empty(len(targets), dtype=targets.dtype if task == "classification" else np.float64)

        for tr_i, te_i in gkf.split(z64, targets, groups=g_arr):
            sc_z = StandardScaler()
            z_tr = sc_z.fit_transform(z64[tr_i])
            z_te = sc_z.transform(z64[te_i])

            sc_s = StandardScaler()
            s_tr = sc_s.fit_transform(s64[tr_i]) * float(tau)
            s_te = sc_s.transform(s64[te_i]) * float(tau)

            x_tr_f = np.concatenate([z_tr, s_tr], axis=1) if tau > 0.0 else z_tr
            x_te_f = np.concatenate([z_te, s_te], axis=1) if tau > 0.0 else z_te

            if task == "classification":
                if len(np.unique(targets[tr_i])) < 2:
                    oof_base[te_i] = targets[tr_i][0]
                    oof_fused[te_i] = targets[tr_i][0]
                    continue
                clf_b = LogisticRegression(C=1.5, max_iter=1000, class_weight="balanced", random_state=42)
                clf_b.fit(z_tr, targets[tr_i])
                oof_base[te_i] = clf_b.predict(z_te)

                clf_f = LogisticRegression(C=1.5, max_iter=1000, class_weight="balanced", random_state=42)
                clf_f.fit(x_tr_f, targets[tr_i])
                oof_fused[te_i] = clf_f.predict(x_te_f)
            else:
                reg_b = Ridge(alpha=10.0)
                reg_b.fit(z_tr, targets[tr_i])
                oof_base[te_i] = reg_b.predict(z_te)

                reg_f = Ridge(alpha=10.0)
                reg_f.fit(x_tr_f, targets[tr_i])
                oof_fused[te_i] = reg_f.predict(x_te_f)

        sc_z_all = StandardScaler()
        z_all = sc_z_all.fit_transform(z64)
        sc_s_all = StandardScaler()
        s_all = sc_s_all.fit_transform(s64) * max(float(tau), 1e-6)
        x_all = np.concatenate([z_all, s_all], axis=1)
        d_z = z64.shape[1]

        if task == "classification":
            labels = sorted(np.unique(targets).tolist())
            base_score = float(f1_score(targets, oof_base, labels=labels, average="macro", zero_division=0))
            fused_score = float(f1_score(targets, oof_fused, labels=labels, average="macro", zero_division=0))
            site_wins = 0
            for g in uniq_g:
                m = g_arr == g
                fb = float(f1_score(targets[m], oof_base[m], labels=labels, average="macro", zero_division=0))
                ff = float(f1_score(targets[m], oof_fused[m], labels=labels, average="macro", zero_division=0))
                if ff > fb:
                    site_wins += 1
            if len(labels) >= 2:
                clf_full = LogisticRegression(C=1.5, max_iter=1000, class_weight="balanced", random_state=42)
                clf_full.fit(x_all, targets)
                coef_p = np.mean(np.abs(clf_full.coef_[:, d_z:]), axis=0)
            else:
                coef_p = np.zeros(s64.shape[1], dtype=np.float64)
            return {
                "metric_name": "Spatial-CV Macro-F1 (higher is better)",
                "base_score": round(base_score, 4),
                "fused_score": round(fused_score, 4),
                "delta": round(fused_score - base_score, 4),
                "sites_improved": site_wins,
                "n_sites": n_groups,
                "plugin_importance": coef_p,
                "oof_base": oof_base,
                "oof_fused": oof_fused,
            }

        base_rmse = float(root_mean_squared_error(targets, oof_base))
        fused_rmse = float(root_mean_squared_error(targets, oof_fused))
        base_r2 = float(r2_score(targets, oof_base))
        fused_r2 = float(r2_score(targets, oof_fused))
        site_wins = 0
        for g in uniq_g:
            m = g_arr == g
            rb = float(root_mean_squared_error(targets[m], oof_base[m]))
            rf = float(root_mean_squared_error(targets[m], oof_fused[m]))
            if rf < rb:
                site_wins += 1
        reg_full = Ridge(alpha=10.0)
        reg_full.fit(x_all, targets)
        coef_p = np.abs(reg_full.coef_[d_z:])
        return {
            "metric_name": "LOSO RMSE m^3/m^3 (lower is better)",
            "base_score": round(base_rmse, 5),
            "fused_score": round(fused_rmse, 5),
            "base_r2": round(base_r2, 4),
            "fused_r2": round(fused_r2, 4),
            "delta": round(fused_rmse - base_rmse, 5),
            "sites_improved": site_wins,
            "n_sites": n_groups,
            "plugin_importance": coef_p,
            "oof_base": oof_base,
            "oof_fused": oof_fused,
        }

    return (evaluate_dual_block_probe,)


@app.cell(hide_code=True)
def _(mo):
    def get_initial_query_params() -> dict[str, str]:
        if mo.app_meta().mode == "script":
            return {}
        try:
            qp = mo.query_params()
            out: dict[str, str] = {}
            for k in ("scenario", "mode", "icc_filter", "color_by", "channel"):
                v = qp.get(k)
                if isinstance(v, list) and v:
                    out[k] = str(v[0])
                elif isinstance(v, str) and v:
                    out[k] = v
            return out
        except Exception:
            return {}

    initial_qp = get_initial_query_params()

    mo.md(
        """
        # GeoPlugin & TESSERA High-Dimensional Embedding Lab (Browser Pyodide WASM)

        **Code is hidden by default** so you can explore interactively first. At any time, click the **App / Code toggle** in the bottom-right corner (or press **`Ctrl+.` / `⌘+.`**) to show all Python cells, edit any formula, filter, or model, and re-run it directly on your own browser's WebAssembly CPU.

        **How to build intuition for the numbers we added to frozen `TESSERA v2.0`:**
        1. **Pick a study scenario** (Monsoon Cloud Blackout `0-S2`, Full-Year `2B-S`, Thermal `ICC` Audit, Forest Terrain & Canopy, `JRC` Surface Water, or `USCRN` `5 cm` Soil Moisture with/without `GWETTOP`).
        2. **Filter the added numbers live** — switch individual sensor streams ON/OFF, isolate low-`ICC` direct physics vs high-`ICC` within-tile centred channels, or color and slice the 2D embedding cloud by any single physical/activity channel's value range.
        3. **Brush-select any cluster** on the scatter plot to compare its exact `TESSERA` embedding values and physical/activity fingerprint against the rest of the cohort while spatially grouped `GroupKFold` validation updates live.
        """
    )
    return get_initial_query_params, initial_qp


@app.cell(hide_code=True)
def _(Path, json, mo, urlopen):
    def load_verified_bundle() -> dict:
        loc = mo.notebook_location()
        candidates = []
        if loc is not None:
            loc_s = str(loc)
            if loc_s.startswith("http://") or loc_s.startswith("https://"):
                base = loc_s.rstrip("/")
                candidates.append(f"{base}/public/verified_geoplugin_sample.json")
                candidates.append(f"{base}/../data/verified_geoplugin_sample.json")
            else:
                p = Path(loc_s)
                if p.is_file():
                    p = p.parent
                candidates.append(p / "public" / "verified_geoplugin_sample.json")
                candidates.append(p.parent / "public" / "data" / "verified_geoplugin_sample.json")
        candidates.append(Path("notebooks/public/verified_geoplugin_sample.json"))
        candidates.append(Path("public/data/verified_geoplugin_sample.json"))

        for cand in candidates:
            if isinstance(cand, str):
                try:
                    with urlopen(cand, timeout=15) as resp:
                        return json.loads(resp.read().decode("utf-8"))
                except Exception:
                    continue
            elif cand.is_file():
                return json.loads(cand.read_text(encoding="utf-8"))
        raise FileNotFoundError("Could not locate verified_geoplugin_sample.json")

    bundle = load_verified_bundle()
    return bundle, load_verified_bundle


@app.cell(hide_code=True)
def _(SCENARIO_SPECS, initial_qp, mo):
    scenario_options = {spec["label"]: key for key, spec in SCENARIO_SPECS.items()}
    init_scen_key = initial_qp.get("scenario", "monsoon_0s2")
    if init_scen_key not in SCENARIO_SPECS:
        init_scen_key = "monsoon_0s2"
    init_scen_label = SCENARIO_SPECS[init_scen_key]["label"]

    mode_options = {
        "TESSERA + ChannelICCProjector GeoPlugins (Recommended)": "fused_icc",
        "TESSERA v2.0 Alone (Frozen Host Baseline)": "host_only",
        "Selected Added Plugin Numbers Alone (No Host)": "plugin_only",
        "TESSERA + Unprojected Added Numbers (Raw Concatenation)": "fused_raw",
    }
    mode_key_to_label = {v: k for k, v in mode_options.items()}
    init_mode_label = mode_key_to_label.get(
        initial_qp.get("mode", "fused_icc"),
        "TESSERA + ChannelICCProjector GeoPlugins (Recommended)",
    )

    icc_filter_options = {
        "All Selected Added Numbers": "all",
        "Low-ICC Local Physics Only (ICC < threshold — kept direct)": "low_icc",
        "High-ICC Regional Channels Only (ICC >= threshold — tile centred)": "high_icc",
    }
    icc_key_to_label = {v: k for k, v in icc_filter_options.items()}
    init_icc_filter_label = icc_key_to_label.get(
        initial_qp.get("icc_filter", "all"),
        "All Selected Added Numbers",
    )

    scenario_picker = mo.ui.dropdown(
        options=scenario_options,
        value=init_scen_label,
        label="1. Study Scenario Preset",
    )
    feature_mode = mo.ui.dropdown(
        options=mode_options,
        value=init_mode_label,
        label="2. Feature Space to Embed",
    )
    reducer_picker = mo.ui.dropdown(
        options=["PCA (Linear, Instant)", "t-SNE (Nonlinear Local Clusters)"],
        value="PCA (Linear, Instant)",
        label="3. 2D Projection Method",
    )
    icc_band_picker = mo.ui.dropdown(
        options=icc_filter_options,
        value=init_icc_filter_label,
        label="4. Filter Added Numbers by Site-ICC Band",
    )
    tau_slider = mo.ui.slider(
        start=0.0,
        stop=1.45,
        step=0.05,
        value=1.0,
        label="Dual-Block Plugin Gain (tau)",
    )
    icc_slider = mo.ui.slider(
        start=0.35,
        stop=0.90,
        step=0.05,
        value=0.50,
        label="ChannelICCProjector Threshold",
    )
    custom_upload = mo.ui.file(
        filetypes=[".json", ".csv"],
        label="Optional: Upload Your Own Explorer Export (.json or .csv)",
    )

    controls_panel = mo.vstack(
        [
            mo.hstack([scenario_picker, feature_mode, reducer_picker], widths="equal", gap=1.0),
            mo.hstack([icc_band_picker, tau_slider, icc_slider, custom_upload], widths="equal", gap=1.0),
        ],
        gap=0.75,
    )
    controls_panel
    return (
        controls_panel,
        custom_upload,
        feature_mode,
        icc_band_picker,
        icc_slider,
        reducer_picker,
        scenario_picker,
        tau_slider,
    )


@app.cell(hide_code=True)
def _(
    SCENARIO_SPECS,
    bundle,
    channel_stream,
    compute_channel_icc_and_project,
    custom_upload,
    icc_slider,
    io,
    json,
    np,
    pd,
    scenario_picker,
):
    scenario_key = scenario_picker.value
    scen_spec = SCENARIO_SPECS[scenario_key]
    custom_note = None

    if custom_upload.value:
        raw_bytes = custom_upload.value[0].contents
        fname = custom_upload.value[0].name.lower()
        if fname.endswith(".csv"):
            cdf = pd.read_csv(io.BytesIO(raw_bytes))
            num_cols = [c for c in cdf.columns if pd.api.types.is_numeric_dtype(cdf[c]) and c not in ("lon", "lat", "observed", "predicted")]
            z_host_all = cdf[num_cols[: min(4, len(num_cols))]].fillna(0.0).to_numpy(dtype=np.float64)
            s_raw_all = cdf[num_cols].fillna(0.0).to_numpy(dtype=np.float64)
            ch_names_all = num_cols
            targets_all = (
                cdf["observed"].astype(str).to_numpy()
                if "observed" in cdf.columns
                else np.array(["Sample"] * len(cdf))
            )
            groups_all = np.array([f"grp_{i % 4}" for i in range(len(cdf))])
            unif_all = np.ones(len(cdf), dtype=np.uint8)
            ids_all = cdf["pixel_id"].astype(str).tolist() if "pixel_id" in cdf.columns else [f"row_{i}" for i in range(len(cdf))]
            regions_all = ["Custom CSV"] * len(cdf)
            task = "classification"
            custom_note = f"Loaded custom CSV `{custom_upload.value[0].name}` ({len(cdf)} rows, {len(ch_names_all)} numeric channels)."
        else:
            parsed = json.loads(raw_bytes.decode("utf-8"))
            rows = parsed.get("pixels", parsed.get("rows", []))
            ch_names_all = parsed.get("plugin_za32_channel_names", [f"ch_{i}" for i in range(len(rows[0].get("plugin_za32", rows[0].get("features12", []))))])
            z_host_all = np.array([r.get("emb_2bs_128d", r.get("features12", [0.0])) for r in rows], dtype=np.float64)
            s_raw_all = np.array([r.get("plugin_za32", r.get("features12", [0.0])) for r in rows], dtype=np.float64)
            targets_all = np.array([str(r.get("worldcover_label", r.get("observed", "Sample"))) for r in rows])
            groups_all = np.array([str(r.get("site_id", f"grp_{i % 4}")) for i, r in enumerate(rows)])
            unif_all = np.array([int(r.get("ssl_uniform", 1)) for r in rows], dtype=np.uint8)
            ids_all = [str(r.get("pixel_id", r.get("id", f"row_{i}"))) for i, r in enumerate(rows)]
            regions_all = [str(r.get("region", "Custom JSON")) for r in rows]
            task = "classification"
            custom_note = f"Loaded custom JSON `{custom_upload.value[0].name}` ({len(rows)} rows)."
    elif scen_spec["dataset"] == "uscrn":
        ovs = bundle["uscrn_overpasses"]
        z_host_all = np.array([r["emb_2bl_32d"] + r["gcov_overpass_9d"] for r in ovs], dtype=np.float64)
        s_raw_all = np.array(
            [r["nisar_stats_12d"] + r["terrain_morph_8d"] + r["met_causal_8d"] + r["landsat_causal_3d"] for r in ovs],
            dtype=np.float64,
        )
        ch_names_all = (
            bundle["nisar_stats_12d_names"]
            + bundle["plugin_za32_channel_names"][10:18]
            + bundle["met_causal_8d_names"]
            + ["lst_causal_k_norm", "lst_causal_lag_norm", "lst_causal_valid"]
        )
        targets_all = np.array([float(r["vwc_5cm_m3m3"]) for r in ovs], dtype=np.float64)
        groups_all = np.array([str(r["station_id"]) for r in ovs])
        unif_all = np.ones(len(ovs), dtype=np.uint8)
        ids_all = [f"{r['station_id']}_ov{r['overpass_idx']:02d}" for r in ovs]
        regions_all = [f"{r['state']} ({r['station_id']})" for r in ovs]
        task = "regression"
    else:
        pxs = bundle["pixels"]
        all_names = bundle["plugin_za32_channel_names"]
        if scen_spec["dataset"] == "india_monsoon":
            z_host_all = np.array([r["emb_monsoon_64d"] for r in pxs], dtype=np.float64)
            s_raw_all = np.array([r["plugin_za32"][10:32] for r in pxs], dtype=np.float64)
            ch_names_all = all_names[10:32]
            targets_all = np.array([str(r["worldcover_label"]) for r in pxs])
        elif scen_spec["dataset"] == "india_jrc":
            z_host_all = np.array([r["emb_2bs_128d"] for r in pxs], dtype=np.float64)
            s_raw_all = np.array([r["plugin_za32"] for r in pxs], dtype=np.float64)
            ch_names_all = all_names
            targets_all = np.array([str(r["jrc_class"]) for r in pxs])
        else:
            z_host_all = np.array([r["emb_2bs_128d"] for r in pxs], dtype=np.float64)
            s_raw_all = np.array([r["plugin_za32"] for r in pxs], dtype=np.float64)
            ch_names_all = all_names
            targets_all = np.array([str(r["worldcover_label"]) for r in pxs])
        groups_all = np.array([str(r["site_id"]) for r in pxs])
        unif_all = np.array([int(r["ssl_uniform"]) for r in pxs], dtype=np.uint8)
        ids_all = [str(r["pixel_id"]) for r in pxs]
        regions_all = [f"{r['region']} ({r['state']})" for r in pxs]
        task = "classification"

    s_proj_all, icc_vals_all, flagged_idxs_all = compute_channel_icc_and_project(
        s_raw_all, groups_all, unif_all, icc_threshold=icc_slider.value
    )
    available_streams = list(dict.fromkeys(channel_stream(c) for c in ch_names_all))
    default_streams = [s for s in scen_spec["default_streams"] if s in available_streams] or available_streams
    available_regions = sorted(set(regions_all))
    if task == "regression":
        labels_all = [
            "Dry (<0.15)" if v < 0.15 else ("Moist (0.15-0.28)" if v < 0.28 else "Wet (>=0.28 m3/m3)")
            for v in targets_all
        ]
    else:
        labels_all = [str(v) for v in targets_all]
    available_classes = sorted(set(labels_all))
    return (
        available_classes,
        available_regions,
        available_streams,
        ch_names_all,
        custom_note,
        default_streams,
        flagged_idxs_all,
        groups_all,
        icc_vals_all,
        ids_all,
        labels_all,
        regions_all,
        s_proj_all,
        s_raw_all,
        scen_spec,
        targets_all,
        task,
        unif_all,
        z_host_all,
    )


@app.cell(hide_code=True)
def _(
    available_classes,
    available_regions,
    available_streams,
    ch_names_all,
    default_streams,
    initial_qp,
    mo,
    scen_spec,
):
    stream_filter = mo.ui.multiselect(
        options=available_streams,
        value=default_streams,
        label="5. Active Added-Number Streams (Toggle ON/OFF live)",
    )
    region_filter = mo.ui.multiselect(
        options=available_regions,
        value=available_regions,
        label="6. Filter Landscapes / Stations",
    )
    class_filter = mo.ui.multiselect(
        options=available_classes,
        value=available_classes,
        label="7. Filter Land-Cover / Moisture Classes",
    )

    color_options = {
        "Ground-Truth Class / Moisture Regime": "label",
        "Focus Added Number Value (Continuous Heatmap)": "channel",
        "Landscape / USCRN Station": "region",
    }
    color_key_to_label = {v: k for k, v in color_options.items()}
    init_color_label = color_key_to_label.get(
        initial_qp.get("color_by", "label"),
        "Ground-Truth Class / Moisture Regime",
    )
    color_by_picker = mo.ui.dropdown(
        options=color_options,
        value=init_color_label,
        label="8. Color 2D Embedding Map By",
    )

    qp_ch = initial_qp.get("channel", "")
    init_focus_ch = qp_ch if qp_ch in ch_names_all else (
        scen_spec["default_channel"] if scen_spec["default_channel"] in ch_names_all else ch_names_all[0]
    )
    focus_channel_picker = mo.ui.dropdown(
        options=ch_names_all,
        value=init_focus_ch,
        label="9. Focus Added Number (Inspect, Color & Slice)",
    )
    pct_range_slider = mo.ui.range_slider(
        start=0,
        stop=100,
        step=5,
        value=[0, 100],
        label="10. Slice Embedding Points by Focus Channel Percentile (%)",
    )

    filter_panel = mo.vstack(
        [
            mo.md(f"> **Active Scenario:** {scen_spec['summary']}"),
            mo.hstack([stream_filter, region_filter, class_filter], widths="equal", gap=1.0),
            mo.hstack([color_by_picker, focus_channel_picker, pct_range_slider], widths="equal", gap=1.0),
        ],
        gap=0.75,
    )
    filter_panel
    return (
        class_filter,
        color_by_picker,
        filter_panel,
        focus_channel_picker,
        pct_range_slider,
        region_filter,
        stream_filter,
    )


@app.cell(hide_code=True)
def _(
    ch_names_all,
    class_filter,
    filter_channel_indices,
    flagged_idxs_all,
    focus_channel_picker,
    groups_all,
    icc_band_picker,
    icc_slider,
    icc_vals_all,
    ids_all,
    labels_all,
    np,
    pct_range_slider,
    region_filter,
    regions_all,
    s_proj_all,
    s_raw_all,
    stream_filter,
    targets_all,
    z_host_all,
):
    active_ch_idxs = filter_channel_indices(
        ch_names_all,
        icc_vals_all,
        list(stream_filter.value),
        icc_band_picker.value,
        icc_slider.value,
    )
    if not active_ch_idxs:
        active_ch_idxs = [0]

    ch_names = [ch_names_all[i] for i in active_ch_idxs]
    icc_vals = icc_vals_all[active_ch_idxs]
    flagged_set_all = set(flagged_idxs_all)
    flagged_idxs = [pos for pos, orig_i in enumerate(active_ch_idxs) if orig_i in flagged_set_all]

    focus_ch = focus_channel_picker.value
    focus_orig_idx = ch_names_all.index(focus_ch) if focus_ch in ch_names_all else active_ch_idxs[0]
    focus_vec_all = s_raw_all[:, focus_orig_idx]
    lo_pct, hi_pct = pct_range_slider.value
    v_lo = float(np.percentile(focus_vec_all, lo_pct))
    v_hi = float(np.percentile(focus_vec_all, hi_pct))

    reg_set = set(region_filter.value) if region_filter.value else set(regions_all)
    cls_set = set(class_filter.value) if class_filter.value else set(labels_all)

    row_mask = np.array(
        [
            (regions_all[i] in reg_set)
            and (labels_all[i] in cls_set)
            and (v_lo - 1e-12 <= float(focus_vec_all[i]) <= v_hi + 1e-12)
            for i in range(len(ids_all))
        ],
        dtype=bool,
    )
    if int(row_mask.sum()) < 8:
        row_mask = np.ones(len(ids_all), dtype=bool)
        slice_fallback_note = "Filter matched fewer than 8 points — temporarily showing all rows."
    else:
        slice_fallback_note = ""

    z_host = z_host_all[row_mask]
    s_raw = s_raw_all[np.ix_(row_mask, active_ch_idxs)]
    s_proj = s_proj_all[np.ix_(row_mask, active_ch_idxs)]
    focus_vals = focus_vec_all[row_mask]
    targets = targets_all[row_mask]
    groups = groups_all[row_mask]
    ids = [ids_all[i] for i in range(len(ids_all)) if row_mask[i]]
    regions = [regions_all[i] for i in range(len(regions_all)) if row_mask[i]]
    labels = [labels_all[i] for i in range(len(labels_all)) if row_mask[i]]

    return (
        active_ch_idxs,
        ch_names,
        flagged_idxs,
        focus_ch,
        focus_vals,
        groups,
        icc_vals,
        ids,
        labels,
        regions,
        s_proj,
        s_raw,
        slice_fallback_note,
        targets,
        v_hi,
        v_lo,
        z_host,
    )


@app.cell(hide_code=True)
def _(
    PCA,
    StandardScaler,
    TSNE,
    ch_names,
    feature_mode,
    focus_ch,
    focus_vals,
    groups,
    ids,
    labels,
    np,
    pd,
    reducer_picker,
    regions,
    s_proj,
    s_raw,
    targets,
    tau_slider,
    z_host,
):
    fmode = feature_mode.value
    z_scaled = StandardScaler().fit_transform(z_host)
    sr_scaled = StandardScaler().fit_transform(s_raw) * float(tau_slider.value)
    sp_scaled = StandardScaler().fit_transform(s_proj) * float(tau_slider.value)

    if fmode == "host_only":
        x_mat = z_scaled
    elif fmode == "plugin_only":
        x_mat = sp_scaled
    elif fmode == "fused_raw":
        x_mat = np.concatenate([z_scaled, sr_scaled], axis=1)
    else:
        x_mat = np.concatenate([z_scaled, sp_scaled], axis=1)

    if reducer_picker.value.startswith("t-SNE"):
        perp = max(5, min(30, max(5, len(x_mat) // 8)))
        coords = TSNE(n_components=2, perplexity=perp, init="pca", learning_rate="auto", random_state=42).fit_transform(x_mat)
    else:
        if x_mat.shape[1] >= 2:
            coords = PCA(n_components=2, random_state=42).fit_transform(x_mat)
        else:
            coords = np.column_stack([x_mat[:, 0], np.zeros(len(x_mat))])

    embed_df = pd.DataFrame(
        {
            "index": np.arange(len(ids)),
            "pixel_id": ids,
            "region": regions,
            "site_id": groups.tolist(),
            "label": labels,
            "target_val": targets.tolist(),
            "focus_value": np.round(focus_vals, 4),
            "focus_channel": [focus_ch] * len(ids),
            "dim_1": np.round(coords[:, 0], 4),
            "dim_2": np.round(coords[:, 1], 4),
            "tessera_l2_norm": np.round(np.linalg.norm(z_host, axis=1), 4),
            "tessera_d0": np.round(z_host[:, 0], 4),
            "tessera_d1": np.round(z_host[:, 1], 4),
            "tessera_d2": np.round(z_host[:, 2], 4),
        }
    )
    for ci, cname in enumerate(ch_names):
        embed_df[cname] = np.round(s_raw[:, ci], 4)

    return coords, embed_df, x_mat


@app.cell(hide_code=True)
def _(
    evaluate_dual_block_probe,
    groups,
    s_proj,
    s_raw,
    targets,
    task,
    tau_slider,
    z_host,
):
    probe_icc = evaluate_dual_block_probe(
        z_host, s_proj, targets, groups, task=task, tau=tau_slider.value
    )
    probe_raw = evaluate_dual_block_probe(
        z_host, s_raw, targets, groups, task=task, tau=tau_slider.value
    )
    return probe_icc, probe_raw


@app.cell(hide_code=True)
def _(
    ch_names,
    channel_desc,
    custom_note,
    flagged_idxs,
    focus_ch,
    icc_slider,
    mo,
    np,
    probe_icc,
    probe_raw,
    s_raw,
    slice_fallback_note,
    task,
    tau_slider,
    v_hi,
    v_lo,
):
    sign = "+" if probe_icc["delta"] >= 0 else ""
    extra_r2 = (
        f" · Pooled R²: `{probe_icc['base_r2']}` -> **`{probe_icc['fused_r2']}`**"
        if task == "regression" and "base_r2" in probe_icc
        else ""
    )
    note_lines = []
    if custom_note:
        note_lines.append(f"> {custom_note}")
    if slice_fallback_note:
        note_lines.append(f"> {slice_fallback_note}")
    if probe_icc.get("note"):
        note_lines.append(f"> {probe_icc['note']}")
    note_block = "\n".join(note_lines)

    base_s = "N/A" if np.isnan(probe_icc["base_score"]) else f"`{probe_icc['base_score']}`"
    raw_s = "N/A" if np.isnan(probe_raw["fused_score"]) else f"`{probe_raw['fused_score']}`"
    icc_s = "N/A" if np.isnan(probe_icc["fused_score"]) else f"**`{probe_icc['fused_score']}`**"

    summary_callout = mo.md(
        f"""
        {note_block}
        ### Live Spatially-Grouped Verification (`{len(s_raw)}` filtered points · `{len(ch_names)}` active added numbers · `{probe_icc['n_sites']}` sites/stations · `tau = {tau_slider.value:.2f}`)

        **Focus Added Number:** `{focus_ch}` — {channel_desc(focus_ch)} *(active value slice: `{v_lo:.3f}` to `{v_hi:.3f}`)*

        | Model Variant | {probe_icc['metric_name']} | Delta vs Frozen TESSERA | Sites Improved |
        |---|---:|---:|---:|
        | **Frozen TESSERA v2.0 Alone** | {base_s} | `0.0000` | — |
        | **+ Unprojected Selected Numbers ({s_raw.shape[1]} ch)** | {raw_s} | `{probe_raw['delta']:+.4f}` | `{probe_raw['sites_improved']}/{probe_raw['n_sites']}` |
        | **+ ChannelICCProjector Selected Numbers ({len(flagged_idxs)}/{s_raw.shape[1]} ch centred at ICC >= {icc_slider.value:.2f})** | {icc_s} | **`{sign}{probe_icc['delta']}`** | **`{probe_icc['sites_improved']}/{probe_icc['n_sites']}`** |

        {extra_r2}
        """
    )
    summary_callout
    return (summary_callout,)


@app.cell(hide_code=True)
def _(alt, color_by_picker, embed_df, feature_mode, focus_ch, mo):
    cmode = color_by_picker.value
    if cmode == "channel":
        color_enc = alt.Color(
            "focus_value:Q",
            title=f"{focus_ch} (added number)",
            scale=alt.Scale(scheme="viridis"),
        )
        title_str = f"2D Embedding Cloud ({feature_mode.value}) Colored by Added Number `{focus_ch}` — Drag Mouse to Select Cluster"
    elif cmode == "region":
        color_enc = alt.Color("region:N", title="Landscape / Station")
        title_str = f"2D Embedding Cloud ({feature_mode.value}) Colored by Site / Region — Drag Mouse to Select Cluster"
    else:
        color_enc = alt.Color("label:N", title="Ground-Truth Class / Moisture")
        title_str = f"2D Embedding Cloud ({feature_mode.value}) — Drag Mouse to Select Cluster"

    scatter = (
        alt.Chart(embed_df)
        .mark_circle(size=64, opacity=0.86)
        .encode(
            x=alt.X("dim_1:Q", title="Embedding Dimension 1"),
            y=alt.Y("dim_2:Q", title="Embedding Dimension 2"),
            color=color_enc,
            tooltip=["pixel_id:N", "region:N", "label:N", "focus_channel:N", "focus_value:Q", "tessera_l2_norm:Q", "dim_1:Q", "dim_2:Q"],
        )
        .properties(width=700, height=450, title=title_str)
    )
    embed_chart = mo.ui.altair_chart(scatter)
    embed_chart
    return embed_chart, scatter


@app.cell(hide_code=True)
def _(alt, ch_names, channel_desc, channel_stream, flagged_idxs, icc_slider, icc_vals, mo, np, pd, probe_icc, s_raw):
    icc_df = pd.DataFrame(
        {
            "stream": [channel_stream(c) for c in ch_names],
            "channel": ch_names,
            "meaning": [channel_desc(c) for c in ch_names],
            "mean": np.round(np.mean(s_raw, axis=0), 3),
            "std": np.round(np.std(s_raw, axis=0), 3),
            "site_icc": np.round(icc_vals, 4),
            "status": ["Centred (ICC >= thr)" if i in flagged_idxs else "Direct Physical" for i in range(len(ch_names))],
            "probe_weight": np.round(probe_icc["plugin_importance"], 4),
        }
    )
    icc_bar = (
        alt.Chart(icc_df)
        .mark_bar()
        .encode(
            x=alt.X("site_icc:Q", title="Label-Blind Site ICC (Share of Variance Between Sites)", scale=alt.Scale(domain=[0, 1])),
            y=alt.Y("channel:N", sort="-x", title="Active Added Plugin Channel"),
            color=alt.Color(
                "status:N",
                scale=alt.Scale(
                    domain=["Direct Physical", "Centred (ICC >= thr)"],
                    range=["#0f766e", "#d97706"],
                ),
            ),
            tooltip=["stream:N", "channel:N", "meaning:N", "site_icc:Q", "status:N", "probe_weight:Q"],
        )
        .properties(width=460, height=max(240, len(ch_names) * 16), title=f"Site-ICC Audit of Active Channels (Threshold = {icc_slider.value:.2f})")
    )
    rule = alt.Chart(pd.DataFrame({"thr": [icc_slider.value]})).mark_rule(color="#b91c1c", strokeDash=[5, 4], strokeWidth=2).encode(x="thr:Q")

    weight_bar = (
        alt.Chart(icc_df.sort_values("probe_weight", ascending=False).head(12))
        .mark_bar(color="#1d4ed8")
        .encode(
            x=alt.X("probe_weight:Q", title="Mean |Linear Readout Weight|"),
            y=alt.Y("channel:N", sort="-x", title="Most Influential Active Added Numbers"),
            tooltip=["stream:N", "channel:N", "probe_weight:Q", "site_icc:Q", "meaning:N"],
        )
        .properties(width=460, height=280, title="Which Active Added Numbers Helped TESSERA Most?")
    )

    channel_catalog_table = mo.ui.table(icc_df.sort_values("probe_weight", ascending=False), selection=None)
    diagnostics_section = mo.vstack(
        [
            mo.hstack([icc_bar + rule, weight_bar], gap=1.2, wrap=True),
            mo.md("### Dictionary & Live Weights of Currently Filtered Added Numbers"),
            channel_catalog_table,
        ],
        gap=0.75,
    )
    diagnostics_section
    return channel_catalog_table, diagnostics_section, icc_bar, icc_df, rule, weight_bar


@app.cell(hide_code=True)
def _(ch_names, embed_chart, embed_df, focus_ch, mo, np, plt):
    sel_df = embed_chart.value if len(embed_chart.value) > 0 else embed_df.head(12)
    sel_label = (
        f"Inspecting {len(sel_df)} brush-selected points"
        if len(embed_chart.value) > 0
        else "No box selected yet — showing first 12 filtered points (drag on the scatter plot above to drill down)"
    )

    sel_idx = sel_df["index"].to_numpy(dtype=int)
    show_chs = ch_names[: min(12, len(ch_names))]
    all_means = np.array([embed_df[c].mean() for c in show_chs])
    all_stds = np.array([max(float(embed_df[c].std()), 1e-6) for c in show_chs])
    sel_z = np.array([(embed_df.iloc[sel_idx][c].mean() - all_means[i]) / all_stds[i] for i, c in enumerate(show_chs)])

    fig, ax = plt.subplots(figsize=(9.5, max(2.4, 0.28 * len(show_chs) + 0.8)))
    colors = ["#0f766e" if v >= 0 else "#b91c1c" for v in sel_z]
    ax.barh(show_chs[::-1], sel_z[::-1], color=colors[::-1])
    ax.axvline(0.0, color="#334155", linewidth=1.0)
    ax.set_xlabel("Selected Cluster Deviation from Filtered Cohort Mean (z-score)")
    ax.set_title("Physical & Activity Fingerprint of Selected Points")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    plt.tight_layout()

    preview_chs = [focus_ch] + [c for c in ch_names[:8] if c != focus_ch]
    cols_preview = ["pixel_id", "region", "label", "tessera_l2_norm", "tessera_d0", "tessera_d1"] + [c for c in preview_chs if c in sel_df.columns]
    sel_table = mo.ui.table(sel_df[cols_preview])
    drilldown = mo.vstack(
        [
            mo.md(f"### Drill-Down: Exact TESSERA & Filtered Added Numbers ({sel_label})"),
            mo.as_html(fig),
            sel_table,
        ]
    )
    plt.close(fig)
    drilldown
    return drilldown, sel_df, sel_table


@app.cell(hide_code=True)
def _(compute_channel_icc_and_project, evaluate_dual_block_probe, filter_channel_indices, np):
    def test_channel_icc_projector_and_dual_block_probe():
        rng = np.random.default_rng(7)
        n_per = 25
        sites = np.repeat(["S0", "S1", "S2", "S3"], n_per)
        unif = np.ones(len(sites), dtype=np.uint8)
        ch0 = np.repeat([10.0, 20.0, 30.0, 40.0], n_per) + rng.normal(0, 0.05, len(sites))
        ch1 = rng.normal(0, 1.0, len(sites))
        feats = np.column_stack([ch0, ch1])
        proj, icc, flagged = compute_channel_icc_and_project(feats, sites, unif, icc_threshold=0.50)
        assert icc[0] > 0.99
        assert icc[1] < 0.25
        assert flagged == [0]
        assert np.allclose(proj[:, 1], feats[:, 1])
        assert abs(float(np.mean(proj[sites == "S0", 0]))) < 1e-6

        names = ["lst_k_mean_norm", "alos_rvi_l"]
        assert filter_channel_indices(names, icc, ["Landsat Thermal", "ALOS PALSAR L-Band"], "low_icc", 0.50) == [1]
        assert filter_channel_indices(names, icc, ["Landsat Thermal", "ALOS PALSAR L-Band"], "high_icc", 0.50) == [0]
        assert filter_channel_indices(names, icc, ["ALOS PALSAR L-Band"], "all", 0.50) == [1]

        z = rng.normal(0, 1.0, (len(sites), 8))
        y = np.where(ch1 > 0.0, "Wet", "Dry")
        res = evaluate_dual_block_probe(z, proj, y, sites, task="classification", tau=1.0)
        assert res["fused_score"] > res["base_score"]
        assert res["n_sites"] == 4

    return (test_channel_icc_projector_and_dual_block_probe,)


if __name__ == "__main__":
    app.run()
