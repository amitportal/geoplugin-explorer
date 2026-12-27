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
Lets anyone brush-select high-dimensional pixel embeddings, inspect the exact TESSERA and
physical/activity plugin numbers added to each pixel, audit per-channel site ICC leakage,
and run leak-free spatially grouped probes comparing TESSERA alone vs TESSERA + GeoPlugin.
"""

import marimo

__generated_with = "0.26.1"
app = marimo.App(width="full", app_title="GeoPlugin & TESSERA High-Dimensional Embedding Explorer")


@app.cell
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


@app.cell
def _(np):
    def compute_channel_icc_and_project(
        features: np.ndarray,
        site_ids: np.ndarray,
        uniform_mask: np.ndarray,
        icc_threshold: float = 0.50,
    ) -> tuple[np.ndarray, np.ndarray, list[int]]:
        """Label-blind per-channel site ICC audit & ChannelICCProjector orthogonal tile centring."""
        x64 = np.asarray(features, dtype=np.float64)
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

    return (compute_channel_icc_and_project,)


@app.cell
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
        """Spatially grouped leak-free evaluation comparing frozen host vs host + plugin (tau)."""
        z64 = np.asarray(z_host, dtype=np.float64)
        s64 = np.asarray(s_plugin, dtype=np.float64)
        g_arr = np.asarray(groups)
        uniq_g = np.unique(g_arr)
        n_splits = min(len(uniq_g), 6 if task == "classification" else len(uniq_g))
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

        # Fit full model solely to extract plugin channel importances (mean abs weight)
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
            clf_full = LogisticRegression(C=1.5, max_iter=1000, class_weight="balanced", random_state=42)
            clf_full.fit(x_all, targets)
            coef_p = np.mean(np.abs(clf_full.coef_[:, d_z:]), axis=0)
            return {
                "metric_name": "Spatial-CV Macro-F1 (higher is better)",
                "base_score": round(base_score, 4),
                "fused_score": round(fused_score, 4),
                "delta": round(fused_score - base_score, 4),
                "sites_improved": site_wins,
                "n_sites": int(len(uniq_g)),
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
            "n_sites": int(len(uniq_g)),
            "plugin_importance": coef_p,
            "oof_base": oof_base,
            "oof_fused": oof_fused,
        }

    return (evaluate_dual_block_probe,)


@app.cell(hide_code=True)
def _(mo):
    mo.md(
        """
        # GeoPlugin & TESSERA High-Dimensional Embedding Lab (WASM)

        Inspired by `marimo-team/examples/explore_high_dimensional_data`, this interactive WebAssembly notebook runs **100% inside your browser** (via Pyodide).

        **What you can inspect directly here:**
        1. **Compare embedding spaces** — switch between frozen `TESSERA v2.0` (`128-D`) alone, the physical and activity plugin channels we added (`32-D` zero-account or `NISAR_Stats_12D` + `Terrain_Morph_8D` + `Met_Causal_8D`), unprojected concatenation, and `ChannelICCProjector` (`ICC < 0.50`).
        2. **Brush-select points with your mouse** — drag a rectangle on the scatter plot to inspect the exact `TESSERA` embedding numbers alongside every added physical/activity channel for those real pixels or soil-moisture stations.
        3. **Verify how the added numbers help TESSERA** — watch spatially grouped (`GroupKFold`) cross-validation scores, site-by-site wins, per-channel `ICC` shortcut diagnostics, and learned channel weights update live as you slide `tau` and `ICC threshold`.
        """
    )
    return


@app.cell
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


@app.cell
def _(mo):
    regime_picker = mo.ui.dropdown(
        options={
            "0-S2 Monsoon Cloud Blackout (6 Indian Landscapes, 360 pixels)": "monsoon_0s2",
            "Full-Year Land Cover (TESSERA 2B-S + ZeroAccount_Fine_32D, 360 pixels)": "worldcover_2bs",
            "Surface Water Regimes (JRC GSW v1.5 1984-2024, 360 pixels)": "jrc_water",
            "Retrospective 5 cm Topsoil Moisture (12 NOAA USCRN Stations, 164 overpasses)": "uscrn_soil",
        },
        value="0-S2 Monsoon Cloud Blackout (6 Indian Landscapes, 360 pixels)",
        label="1. Benchmark Regime (Real Verified Study Data)",
    )
    feature_mode = mo.ui.dropdown(
        options={
            "TESSERA + ChannelICCProjector GeoPlugins (Recommended)": "fused_icc",
            "TESSERA v2.0 Alone (Frozen Host Baseline)": "host_only",
            "Added GeoPlugin Physical & Activity Numbers Alone": "plugin_only",
            "TESSERA + Unprojected GeoPlugins (Raw Concatenation)": "fused_raw",
        },
        value="TESSERA + ChannelICCProjector GeoPlugins (Recommended)",
        label="2. Feature Space to Embed",
    )
    reducer_picker = mo.ui.dropdown(
        options=["PCA (Linear, Instant)", "t-SNE (Nonlinear Local Clusters)"],
        value="PCA (Linear, Instant)",
        label="3. 2D Projection Method",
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
        label="Optional: Load Your Own Explorer Export (.json or .csv)",
    )
    controls_panel = mo.vstack(
        [
            mo.hstack([regime_picker, feature_mode, reducer_picker], widths="equal", gap=1.0),
            mo.hstack([tau_slider, icc_slider, custom_upload], widths="equal", gap=1.0),
        ],
        gap=0.75,
    )
    controls_panel
    return (
        controls_panel,
        custom_upload,
        feature_mode,
        icc_slider,
        reducer_picker,
        regime_picker,
        tau_slider,
    )


@app.cell
def _(
    bundle,
    compute_channel_icc_and_project,
    custom_upload,
    icc_slider,
    io,
    json,
    np,
    pd,
    regime_picker,
):
    regime = regime_picker.value
    custom_note = None

    if custom_upload.value:
        raw_bytes = custom_upload.value[0].contents
        fname = custom_upload.value[0].name.lower()
        if fname.endswith(".csv"):
            cdf = pd.read_csv(io.BytesIO(raw_bytes))
            num_cols = [c for c in cdf.columns if pd.api.types.is_numeric_dtype(cdf[c]) and c not in ("lon", "lat", "observed", "predicted")]
            z_host = cdf[num_cols[: min(4, len(num_cols))]].fillna(0.0).to_numpy(dtype=np.float64)
            s_raw = cdf[num_cols].fillna(0.0).to_numpy(dtype=np.float64)
            ch_names = num_cols
            targets = (
                cdf["observed"].astype(str).to_numpy()
                if "observed" in cdf.columns
                else np.array(["Sample"] * len(cdf))
            )
            groups = np.array([f"grp_{i % 4}" for i in range(len(cdf))])
            unif = np.ones(len(cdf), dtype=np.uint8)
            ids = cdf["pixel_id"].astype(str).tolist() if "pixel_id" in cdf.columns else [f"row_{i}" for i in range(len(cdf))]
            regions = ["Custom CSV"] * len(cdf)
            task = "classification"
            custom_note = f"Loaded custom CSV `{custom_upload.value[0].name}` ({len(cdf)} rows, {len(ch_names)} numeric channels)."
        else:
            parsed = json.loads(raw_bytes.decode("utf-8"))
            rows = parsed.get("pixels", parsed.get("rows", []))
            ch_names = parsed.get("plugin_za32_channel_names", [f"ch_{i}" for i in range(len(rows[0].get("plugin_za32", rows[0].get("features12", []))))])
            z_host = np.array([r.get("emb_2bs_128d", r.get("features12", [0.0])) for r in rows], dtype=np.float64)
            s_raw = np.array([r.get("plugin_za32", r.get("features12", [0.0])) for r in rows], dtype=np.float64)
            targets = np.array([str(r.get("worldcover_label", r.get("observed", "Sample"))) for r in rows])
            groups = np.array([str(r.get("site_id", f"grp_{i % 4}")) for i, r in enumerate(rows)])
            unif = np.array([int(r.get("ssl_uniform", 1)) for r in rows], dtype=np.uint8)
            ids = [str(r.get("pixel_id", r.get("id", f"row_{i}"))) for i, r in enumerate(rows)]
            regions = [str(r.get("region", "Custom JSON")) for r in rows]
            task = "classification"
            custom_note = f"Loaded custom JSON `{custom_upload.value[0].name}` ({len(rows)} rows)."
    elif regime == "uscrn_soil":
        ovs = bundle["uscrn_overpasses"]
        z_host = np.array([r["emb_2bl_32d"] + r["gcov_overpass_9d"] for r in ovs], dtype=np.float64)
        s_raw = np.array(
            [r["nisar_stats_12d"] + r["terrain_morph_8d"] + r["met_causal_8d"] + r["landsat_causal_3d"] for r in ovs],
            dtype=np.float64,
        )
        ch_names = (
            bundle["nisar_stats_12d_names"]
            + bundle["plugin_za32_channel_names"][10:18]
            + bundle["met_causal_8d_names"]
            + ["lst_causal_k_norm", "lst_causal_lag_norm", "lst_causal_valid"]
        )
        targets = np.array([float(r["vwc_5cm_m3m3"]) for r in ovs], dtype=np.float64)
        groups = np.array([str(r["station_id"]) for r in ovs])
        unif = np.ones(len(ovs), dtype=np.uint8)
        ids = [f"{r['station_id']}_ov{r['overpass_idx']:02d}" for r in ovs]
        regions = [f"{r['state']} ({r['station_id']})" for r in ovs]
        task = "regression"
    else:
        pxs = bundle["pixels"]
        all_names = bundle["plugin_za32_channel_names"]
        if regime == "monsoon_0s2":
            z_host = np.array([r["emb_monsoon_64d"] for r in pxs], dtype=np.float64)
            # ZeroAccount_AllWeather_22D: Terrain(10:18) + Traffic(18:26) + ALOS(26:32)
            s_raw = np.array([r["plugin_za32"][10:32] for r in pxs], dtype=np.float64)
            ch_names = all_names[10:32]
            targets = np.array([str(r["worldcover_label"]) for r in pxs])
        elif regime == "jrc_water":
            z_host = np.array([r["emb_2bs_128d"] for r in pxs], dtype=np.float64)
            s_raw = np.array([r["plugin_za32"] for r in pxs], dtype=np.float64)
            ch_names = all_names
            targets = np.array([str(r["jrc_class"]) for r in pxs])
        else:
            z_host = np.array([r["emb_2bs_128d"] for r in pxs], dtype=np.float64)
            s_raw = np.array([r["plugin_za32"] for r in pxs], dtype=np.float64)
            ch_names = all_names
            targets = np.array([str(r["worldcover_label"]) for r in pxs])
        groups = np.array([str(r["site_id"]) for r in pxs])
        unif = np.array([int(r["ssl_uniform"]) for r in pxs], dtype=np.uint8)
        ids = [str(r["pixel_id"]) for r in pxs]
        regions = [f"{r['region']} ({r['state']})" for r in pxs]
        task = "classification"

    s_proj, icc_vals, flagged_idxs = compute_channel_icc_and_project(
        s_raw, groups, unif, icc_threshold=icc_slider.value
    )
    return (
        ch_names,
        custom_note,
        flagged_idxs,
        groups,
        icc_vals,
        ids,
        regions,
        s_proj,
        s_raw,
        targets,
        task,
        unif,
        z_host,
    )


@app.cell
def _(
    PCA,
    StandardScaler,
    TSNE,
    ch_names,
    feature_mode,
    groups,
    ids,
    np,
    pd,
    reducer_picker,
    regions,
    s_proj,
    s_raw,
    targets,
    task,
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
        perp = max(5, min(30, len(x_mat) // 8))
        coords = TSNE(n_components=2, perplexity=perp, init="pca", learning_rate="auto", random_state=42).fit_transform(x_mat)
    else:
        coords = PCA(n_components=2, random_state=42).fit_transform(x_mat)

    if task == "regression":
        label_col = [
            f"Dry (<0.15)" if v < 0.15 else (f"Moist (0.15-0.28)" if v < 0.28 else "Wet (>=0.28 m3/m3)")
            for v in targets
        ]
    else:
        label_col = [str(v) for v in targets]

    embed_df = pd.DataFrame(
        {
            "index": np.arange(len(ids)),
            "pixel_id": ids,
            "region": regions,
            "site_id": groups.tolist(),
            "label": label_col,
            "target_val": targets.tolist(),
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


@app.cell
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


@app.cell
def _(custom_note, flagged_idxs, icc_slider, mo, probe_icc, probe_raw, s_raw, task, tau_slider):
    sign = "+" if probe_icc["delta"] >= 0 else ""
    better_word = "improved" if ((probe_icc["delta"] > 0 and task == "classification") or (probe_icc["delta"] < 0 and task == "regression")) else "shifted"
    extra_r2 = (
        f" · Pooled R²: `{probe_icc['base_r2']}` -> **`{probe_icc['fused_r2']}`**"
        if task == "regression"
        else ""
    )
    note_line = f"\n> {custom_note}\n" if custom_note else ""
    summary_callout = mo.md(
        f"""
        {note_line}
        ### Live Spatially-Grouped Verification (`GroupKFold` across {probe_icc['n_sites']} disjoint sites/stations, `tau = {tau_slider.value:.2f}`)

        | Model Variant | {probe_icc['metric_name']} | Delta vs Frozen TESSERA | Sites Improved |
        |---|---:|---:|---:|
        | **Frozen TESSERA v2.0 Alone** | `{probe_icc['base_score']}` | `0.0000` | — |
        | **+ Unprojected GeoPlugin ({s_raw.shape[1]} channels)** | `{probe_raw['fused_score']}` | `{probe_raw['delta']:+.4f}` | `{probe_raw['sites_improved']}/{probe_raw['n_sites']}` |
        | **+ ChannelICCProjector GeoPlugin ({len(flagged_idxs)}/{s_raw.shape[1]} channels projected at ICC >= {icc_slider.value:.2f})** | **`{probe_icc['fused_score']}`** | **`{sign}{probe_icc['delta']}`** | **`{probe_icc['sites_improved']}/{probe_icc['n_sites']}`** |

        {extra_r2}
        *Status:* Adding physical & activity plugin channels {better_word} spatially separated out-of-sample performance across `{probe_icc['sites_improved']}/{probe_icc['n_sites']}` landscapes/stations. Drag a box over any points below to inspect their exact `TESSERA` and plugin numbers.
        """
    )
    summary_callout
    return (summary_callout,)


@app.cell
def _(alt, embed_df, feature_mode, mo):
    scatter = (
        alt.Chart(embed_df)
        .mark_circle(size=58, opacity=0.84)
        .encode(
            x=alt.X("dim_1:Q", title="Embedding Dimension 1"),
            y=alt.Y("dim_2:Q", title="Embedding Dimension 2"),
            color=alt.Color("label:N", title="Ground-Truth Class / Moisture"),
            tooltip=["pixel_id:N", "region:N", "label:N", "tessera_l2_norm:Q", "dim_1:Q", "dim_2:Q"],
        )
        .properties(
            width=660,
            height=440,
            title=f"Interactive High-Dimensional Map ({feature_mode.value}) — Drag Mouse to Select Cluster",
        )
    )
    embed_chart = mo.ui.altair_chart(scatter)
    embed_chart
    return embed_chart, scatter


@app.cell
def _(alt, ch_names, flagged_idxs, icc_slider, icc_vals, mo, pd, probe_icc):
    icc_df = pd.DataFrame(
        {
            "channel": ch_names,
            "site_icc": np.round(icc_vals, 4),
            "status": ["Projected (ICC >= threshold)" if i in flagged_idxs else "Direct Physical (Bit-Identical)" for i in range(len(ch_names))],
            "probe_weight": np.round(probe_icc["plugin_importance"], 4),
        }
    )
    icc_bar = (
        alt.Chart(icc_df)
        .mark_bar()
        .encode(
            x=alt.X("site_icc:Q", title="Label-Blind Site ICC (Share of Variance Between Sites)", scale=alt.Scale(domain=[0, 1])),
            y=alt.Y("channel:N", sort="-x", title="Added Plugin Channel"),
            color=alt.Color(
                "status:N",
                scale=alt.Scale(
                    domain=["Direct Physical (Bit-Identical)", "Projected (ICC >= threshold)"],
                    range=["#0f766e", "#d97706"],
                ),
            ),
            tooltip=["channel:N", "site_icc:Q", "status:N", "probe_weight:Q"],
        )
        .properties(width=460, height=max(260, len(ch_names) * 15), title=f"Per-Channel Site ICC Audit (Threshold = {icc_slider.value:.2f})")
    )
    rule = alt.Chart(pd.DataFrame({"thr": [icc_slider.value]})).mark_rule(color="#b91c1c", strokeDash=[5, 4], strokeWidth=2).encode(x="thr:Q")

    weight_bar = (
        alt.Chart(icc_df.sort_values("probe_weight", ascending=False).head(12))
        .mark_bar(color="#1d4ed8")
        .encode(
            x=alt.X("probe_weight:Q", title="Mean |Linear Readout Weight|"),
            y=alt.Y("channel:N", sort="-x", title="Top 12 Influential Plugin Channels"),
            tooltip=["channel:N", "probe_weight:Q", "site_icc:Q"],
        )
        .properties(width=460, height=280, title="Which Added Numbers Helped TESSERA Most?")
    )

    diagnostics_row = mo.hstack([icc_bar + rule, weight_bar], gap=1.2, wrap=True)
    diagnostics_row
    return diagnostics_row, icc_bar, icc_df, rule, weight_bar


@app.cell
def _(ch_names, embed_chart, embed_df, mo, np, plt):
    sel_df = embed_chart.value if len(embed_chart.value) > 0 else embed_df.head(12)
    sel_label = (
        f"Inspecting {len(sel_df)} brush-selected points"
        if len(embed_chart.value) > 0
        else "No box selected yet — showing first 12 points (drag on the scatter plot above to drill down)"
    )

    # Compare selected points' mean standardized plugin profile vs overall cohort
    sel_idx = sel_df["index"].to_numpy(dtype=int)
    show_chs = ch_names[: min(12, len(ch_names))]
    all_means = np.array([embed_df[c].mean() for c in show_chs])
    all_stds = np.array([max(float(embed_df[c].std()), 1e-6) for c in show_chs])
    sel_z = np.array([(embed_df.iloc[sel_idx][c].mean() - all_means[i]) / all_stds[i] for i, c in enumerate(show_chs)])

    fig, ax = plt.subplots(figsize=(9.5, 3.0))
    colors = ["#0f766e" if v >= 0 else "#b91c1c" for v in sel_z]
    ax.barh(show_chs[::-1], sel_z[::-1], color=colors[::-1])
    ax.axvline(0.0, color="#334155", linewidth=1.0)
    ax.set_xlabel("Selected Cluster Deviation from Cohort Mean (z-score)")
    ax.set_title("Physical & Activity Fingerprint of Selected Points")
    ax.spines["top"].set_visible(False)
    ax.spines["right"].set_visible(False)
    plt.tight_layout()

    cols_preview = ["pixel_id", "region", "label", "tessera_l2_norm", "tessera_d0", "tessera_d1"] + ch_names[:8]
    sel_table = mo.ui.table(sel_df[cols_preview])
    drilldown = mo.vstack(
        [
            mo.md(f"### Drill-Down: Exact TESSERA & Added Plugin Numbers ({sel_label})"),
            mo.as_html(fig),
            sel_table,
        ]
    )
    plt.close(fig)
    drilldown
    return drilldown, sel_df, sel_table


@app.cell
def _(compute_channel_icc_and_project, evaluate_dual_block_probe, np):
    def test_channel_icc_projector_and_dual_block_probe():
        rng = np.random.default_rng(7)
        n_per = 25
        sites = np.repeat(["S0", "S1", "S2", "S3"], n_per)
        unif = np.ones(len(sites), dtype=np.uint8)
        # Channel 0 is a site-constant regional shortcut (ICC -> 1.0); Channel 1 is pure local physics (ICC -> 0.0)
        ch0 = np.repeat([10.0, 20.0, 30.0, 40.0], n_per) + rng.normal(0, 0.05, len(sites))
        ch1 = rng.normal(0, 1.0, len(sites))
        feats = np.column_stack([ch0, ch1])
        proj, icc, flagged = compute_channel_icc_and_project(feats, sites, unif, icc_threshold=0.50)
        assert icc[0] > 0.99
        assert icc[1] < 0.25
        assert flagged == [0]
        assert np.allclose(proj[:, 1], feats[:, 1])
        assert abs(float(np.mean(proj[sites == "S0", 0]))) < 1e-6

        z = rng.normal(0, 1.0, (len(sites), 8))
        y = np.where(ch1 > 0.0, "Wet", "Dry")
        res = evaluate_dual_block_probe(z, proj, y, sites, task="classification", tau=1.0)
        assert res["fused_score"] > res["base_score"]
        assert res["n_sites"] == 4

    return (test_channel_icc_projector_and_dual_block_probe,)


if __name__ == "__main__":
    app.run()
