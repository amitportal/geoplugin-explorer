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
"""GeoPlugin & NISAR-TESSERA: Interactive Step-by-Step Tutorial & Embedding Lab (WASM-Compatible Marimo App).

Author: Amit Kumar <k.a.m.i.t@protonmail.com>
License: AGPL-3.0-or-later

Runs 100% locally in the browser via WebAssembly (Pyodide) or via `uv run marimo edit`.
Auto-runs on startup so visitors see live interactive explanations, animations, and charts
immediately without clicking "Run all stale cells". Supports deep-linked lesson and scenario
URLs (?lesson=1&scenario=monsoon_0s2&color_by=channel&channel=alos_rvi_l), hidden code by
default with full browser-side editing and re-execution, interactive filtering of added
physical and human-activity numbers by stream, site ICC band, and value percentile, plus
live spatially grouped (GroupKFold) verification comparing frozen TESSERA vs +GeoPlugin.
"""

import marimo

__generated_with = "0.26.1"
app = marimo.App(
    width="full",
    app_title="GeoPlugin & TESSERA Interactive Step-by-Step Tutorial & Embedding Lab",
)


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
        "alos_rvi_l": ("ALOS PALSAR L-Band", "L-band Radar Vegetation Index 4 × HV / (HH + HV) (canopy volume structure)"),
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

    MEDIA_ASSETS: list[dict[str, str]] = [
        {
            "gif": "01_three_eyes_monsoon_canopy.gif",
            "png": "01_three_eyes_in_the_sky.png",
            "title": "Three Eyes Over Monsoon Farmland (Optical vs C-Band vs 24.2 cm L-Band)",
            "caption": "Optical sunlight cameras stop at monsoon clouds; 5.55 cm C-band radar bounces off upper leaves; 24.2 cm NISAR L-band radar passes through clouds and leaves to sense wet 5 cm soil and tree trunks. Free under AGPL-3.0 (amitportal.github.io/geoplugin-explorer).",
        },
        {
            "gif": "07_monsoon_embedding_separation.gif",
            "png": "07_monsoon_embedding_separation.png",
            "title": "Monsoon Cloud Blackout (0-S2): Real 10 m Embedding Cloud Separation",
            "caption": "Real 10 m pixels across 6 Indian landscapes with zero optical Sentinel-2. Bolting 22 zero-account all-weather numbers (6.20 MiB mixed median per 11 km block) beside frozen TESSERA v2.0 lifted mean site Macro-F1 from 0.1840 to 0.2687 across 45 of 48 Indian sites (Holm p = 0.00006).",
        },
        {
            "gif": "05_geoplugin_3d_layer_assembly.gif",
            "png": "05_geoplugin_tile_boundary_stack.png",
            "title": "GeoPlugin 10 m Tile-Boundary Stack (Zero Backbone Retraining)",
            "caption": "Instead of retraining a 2-billion-parameter model on GPUs, GeoPlugin snaps physical and road layers beside frozen 10 m TESSERA v2.0 on the exact integer UTM grid and exports 3.7-13.1 KB self-contained .safetensors readout bundles.",
        },
        {
            "gif": "06_regional_shortcut_icc_trap.gif",
            "png": "06_regional_shortcut_icc_trap.png",
            "title": "The Regional Shortcut Trap (Site ICC) & ChannelICCProjector",
            "caption": "Raw regional surface temperature (ICC = 0.836) lets models memorize state climate instead of land cover. ChannelICCProjector subtracts each tile's unlabeled mean for ICC >= 0.50 while keeping 210 m local evaporative cooling (ICC = 0.00012) bit-identical — recovering +0.1122 site F1 on coarse Class II layers (P3.1, Holm p = 0.01016).",
        },
        {
            "gif": "02_village_grid_400x_zoom.gif",
            "png": "02_field_sharpness_10m_vs_200m.png",
            "title": "400x Finer 10 m Pixel Grid & Lower Pooled 5 cm Soil-Moisture Error (10 m vs 200 m)",
            "caption": "Inside one 200 m official L3_SME2 square (4 hectares), a 10 m grid contains 400 individual cells; on identical quality-checked USCRN passes (n = 70), pooled 5 cm soil-moisture RMSE was 0.0870 vs 0.11745 m3/m3 (5/7 stations, exploratory p = 0.51562).",
        },
        {
            "gif": "03_twelve_numbers_across_seasons.gif",
            "png": "03_how_12_numbers_work.png",
            "title": "How Repeat 12-Day NISAR Passes Become 12 Plain-Math Summary Numbers",
            "caption": "Zero neural network training: 12 deterministic arithmetic summaries (NISAR_Stats_12D — averages, seasonal swings, vegetation ratio, slope adjustment, and 12-36-day stillness) beat a 752,545-parameter unit-norm radar encoder on 11 of 12 USCRN stations (0.1061 vs 0.1319 m3/m3, Holm p = 0.00391).",
        },
        {
            "gif": "",
            "png": "04_what_worked_and_what_did_not.png",
            "title": "Verified 120-Site, 36-Test Verdict: Confirmed Gains & Honest Limits",
            "caption": "Across 108 Indian landscapes (21 states) and 12 USCRN stations (36 locked tests, 0.0-diff CPU replay), GeoPlugin recorded 10/26 confirmed multi-sensor Holm wins (0 multi-sensor losses), 1 confirmed H2 loss (learned sidecar vs 12 stats), and 25 unconfirmed tests.",
        },
    ]

    TUTORIAL_LESSONS: list[dict] = [
        {
            "id": "1",
            "title": "Step 1 of 6 — Why Wavelength Decides What a Satellite Can See (Monsoon Cloud Blackout)",
            "short": "Step 1: Three Eyes & Monsoon Clouds",
            "scenario": "monsoon_0s2",
            "default_color_by": "channel",
            "default_channel": "alos_rvi_l",
            "gif": "01_three_eyes_monsoon_canopy.gif",
            "png": "01_three_eyes_in_the_sky.png",
            "secondary_gif": "07_monsoon_embedding_separation.gif",
            "secondary_png": "07_monsoon_embedding_separation.png",
            "story": (
                "Stand outside a room while music plays inside. High-pitched treble bounces off the walls; "
                "deep low bass notes roll straight through them. That single fact about wave size governs every "
                "Earth-observing satellite overhead.\n\n"
                "During India's June-to-October monsoon, daylight cameras like **Sentinel-2** use tiny waves "
                "(`0.5-2.2 micrometres`), far smaller than a cloud droplet — so clouds turn the picture pure white "
                "for weeks right when farmers and flood offices need maps most. **Sentinel-1** sends `5.55 cm` "
                "radar pulses that slip past clouds, yet bounce mostly off upper leaves and twigs. **NASA-ISRO NISAR** "
                "and **ALOS** use `24.2 cm` L-band waves — roughly the length of a school ruler — which travel "
                "through both rain clouds and upper leaves to feel standing water, woody trunks, and the top `5 cm` of wet soil."
            ),
            "try_now": (
                "1. Look at **Control 2 (Feature Space)** below and switch between `TESSERA v2.0 Alone` and `TESSERA + ChannelICCProjector GeoPlugins`.\n"
                "2. Drag **Dual-Block Plugin Gain (`tau`)** from `0.00` (zero plugin) up to `1.00`, watching the 2D cloud and the live **Spatially-Grouped Macro-F1** table jump.\n"
                "3. Try coloring the scatter plot by **Ground-Truth Class** vs **Focus Added Number (`alos_rvi_l`)** to see how radar canopy volume separates trees, crops, and water even with zero optical images."
            ),
            "verified": (
                "**Verified 120-Site Study (`P5.2` & `P2.1`):** Under controlled `0-S2` monsoon cloud blackout across "
                "`48` held-out Indian test landscapes (`478,181` pixels), attaching `22` zero-account all-weather "
                "numbers (`6.20 MiB` mixed median per `11 km` block across `103` tiles) lifted mean test-site Macro-F1 "
                "from `0.1840` to `0.2687` on **`45` of `48` sites** (pooled `0.2754 -> 0.3730`, Holm `p = 0.00006`; "
                "terrain and OSM roads alone still added `+0.0527`). On core `2026` NISAR with zero ALOS (`P2.1`), "
                "mean site Macro-F1 rose from `0.1553` to `0.2313` on **`15` of `16` sites** (Holm `p = 0.00037`)."
            ),
            "quiz_question": "Test Your Intuition: During thick July monsoon clouds over flooded paddy fields, which signal actually passes through both clouds and top crop leaves to sense wet ground?",
            "quiz_options": [
                "Sentinel-2 daylight camera (0.5-2.2 micrometre sunlight)",
                "Sentinel-1 short-wave C-band radar (5.55 cm waves)",
                "Long-wave L-band radar like NASA-ISRO NISAR & ALOS (24.2 cm waves)",
            ],
            "quiz_answer": "Long-wave L-band radar like NASA-ISRO NISAR & ALOS (24.2 cm waves)",
            "quiz_explain": (
                "Exactly right! Just like low bass notes pass through walls while high notes bounce off, "
                "24.2 cm L-band waves are much larger than cloud droplets and small leaves — so they pierce "
                "both monsoon clouds and upper crop canopy to read wet soil, standing water, and woody structure."
            ),
        },
        {
            "id": "2",
            "title": "Step 2 of 6 — Bolting New Physics Onto a Frozen Atlas (Without Retraining a Giant AI)",
            "short": "Step 2: Frozen Atlas + Tile-Boundary Plugins",
            "scenario": "worldcover_2bs",
            "default_color_by": "label",
            "default_channel": "twi_proxy_norm",
            "gif": "05_geoplugin_3d_layer_assembly.gif",
            "png": "05_geoplugin_tile_boundary_stack.png",
            "secondary_gif": "",
            "secondary_png": "",
            "story": (
                "Modern Earth foundation models like **TESSERA v2.0** condense a whole year of satellite observations "
                "into `128` frozen numbers for every `10 m x 10 m` square on Earth — like an already-printed planetary "
                "atlas. Whenever a new satellite launches, the usual assumption in AI is that you must fire up a cluster "
                "of data-center GPUs and retrain or side-tune the entire billion-parameter neural network.\n\n"
                "We tested a much simpler engineering question: **what if you never touch a single weight of the frozen "
                "atlas?** Instead, snap transparent sheets of plain physical measurements — hill slopes and drainage "
                "(`Copernicus GLO-30`), local surface cooling (`Landsat Thermal`), road corridors (`OpenStreetMap`), "
                "and long-wave radar (`NISAR` / `ALOS`) — directly beside the `128` frozen numbers on the exact same "
                "integer `10 m` UTM grid, and fit one tiny convex linear readout."
            ),
            "try_now": (
                "1. In **Control 5 (Active Added-Number Streams)** below, click the `x` to remove streams one by one (e.g., drop `Terrain Morphology` or `OSM Traffic & Roads`) and re-add them.\n"
                "2. Scroll to **Which Active Added Numbers Helped TESSERA Most?** to see which concrete physical measurements earn the highest readout weight.\n"
                "3. Switch **Control 2 (Feature Space)** to `Selected Added Plugin Numbers Alone (No Host)` to compare frozen TESSERA alone, plugins alone, and both working together."
            ),
            "verified": (
                "**Verified 120-Site Study (`P6.3` & Cost Ledger):** On the lightweight `28 MB` laptop model (`TESSERA 2B-S`), "
                "bolting `32` zero-account physical and road numbers (`19.68 MiB` mixed median per tile, zero API keys) "
                "lifted annual WorldCover mean test-site Macro-F1 from `0.3537` to `0.3798` across **`44` of `48` Indian sites** "
                "(pooled `0.5216 -> 0.6057`, Holm `p = 0.00006`). The resulting self-contained `.safetensors` readout bundles "
                "occupy just **`3.7 to 13.1 KB`** and run offline on a smartphone in under `1 millisecond`."
            ),
            "quiz_question": "Test Your Intuition: Once a GeoPlugin linear readout is trained beside frozen TESSERA v2.0, how large is the exported self-contained `.safetensors` weight file?",
            "quiz_options": [
                "About 4 to 8 gigabytes (needs a cloud GPU)",
                "About 250 megabytes (needs a workstation)",
                "3.7 to 13.1 kilobytes (smaller than a single phone photo, runs in < 1 ms offline)",
            ],
            "quiz_answer": "3.7 to 13.1 kilobytes (smaller than a single phone photo, runs in < 1 ms offline)",
            "quiz_explain": (
                "Spot on! Because the 2-billion-parameter host model stays completely frozen, all you ever store and "
                "share for a downstream task is a tiny convex readout bundle (3.7-13.1 KB) carrying exact channel "
                "order, scaling, and optional tile-centring metadata."
            ),
        },
        {
            "id": "3",
            "title": "Step 3 of 6 — The Regional Shortcut Trap: How Geography Fools Machine Learning (Site ICC)",
            "short": "Step 3: The Regional Shortcut Trap (ICC)",
            "scenario": "thermal_icc",
            "default_color_by": "channel",
            "default_channel": "lst_local_anom_mean",
            "gif": "06_regional_shortcut_icc_trap.gif",
            "png": "06_regional_shortcut_icc_trap.png",
            "secondary_gif": "",
            "secondary_png": "",
            "story": (
                "Here is a subtle trap that quietly ruins countless geospatial AI models. Imagine training a classifier "
                "using raw surface temperature (`lst_k_mean_norm`) across cool Punjab/Assam plains and hot Kutch "
                "drylands. Rather than learning the real local physics of crops cooling the ground by evaporation, "
                "the model discovers a lazy geographic shortcut: *'hot pixels live in Kutch, cool pixels live in Punjab.'* "
                "The moment you test that model in a brand-new district, its memorized climate rule breaks.\n\n"
                "How do you catch a geographic shortcut **without peeking at a single ground-truth label**? Measure "
                "**Site Intraclass Correlation (`ICC`)**: the share of a channel's variance sitting *between* different "
                "tiles versus *inside* each tile. Raw regional temperature sits at `ICC = 0.836` (almost pure geography), "
                "while `210 m` local evaporative cooling (`lst_local_anom_mean`) sits at `ICC = 0.00012` (pure local physics!). "
                "**ChannelICCProjector** subtracts each tile's own unlabeled average *only* for channels above the threshold "
                "(`ICC >= 0.50`), leaving local physics bit-identical."
            ),
            "try_now": (
                "1. Look at the **Site-ICC Audit** bar chart below: orange bars cross the red dashed threshold (`0.50`) and get tile-centred; teal bars stay untouched.\n"
                "2. Drag **ChannelICCProjector Threshold** from `0.90` down to `0.35`, and switch **Control 4 (Site-ICC Band)** between `Low-ICC Local Physics Only` and `High-ICC Regional Channels Only`.\n"
                "3. Change **Control 9 (Focus Added Number)** from `lst_local_anom_mean` to `lst_k_mean_norm` and color the scatter plot by **Focus Added Number** to see regional climate gradient vs local cooling!"
            ),
            "verified": (
                "**Verified 120-Site Study (`P3.1`, `P4.3`, & Honest Nuance):** Uncentred coarse weather and altitude layers "
                "(`ICC >= 0.78`) crashed core WorldCover site-mean F1 from `0.3188` down to `0.1957`, and within-tile "
                "centring recovered `+0.1122` (`0.1957 -> 0.3079`, `13/16` sites, `P3.1` Holm `p = 0.01016`). Cross-plugin "
                "local thermal cooling transfer (`P4.3`) won on `13/16` sites (`0.3034 -> 0.3219`, Holm `p = 0.00214`). "
                "**Honest caveat:** on full-year `2B-S` WorldCover (`48` sites), unprojected plugins already capture `87%` "
                "of the gain (`+0.0227`), while incremental `ICC` centring (`+0.0034`, `p_raw = 0.114`) stays uncertain — "
                "centring is a crucial diagnostic guardrail, while the physical channels themselves do the heavy lifting."
            ),
            "quiz_question": "Test Your Intuition: Before looking at any ground-truth labels, you measure Site ICC = 0.84 on a thermal channel across 48 Indian tiles. What does that warn you about?",
            "quiz_options": [
                "The satellite sensor is broken and returning NaN values",
                "84% of the channel's variation is between different tiles/regions rather than inside each tile — risking regional memorization",
                "84% of the pixels inside every tile are water",
            ],
            "quiz_answer": "84% of the channel's variation is between different tiles/regions rather than inside each tile — risking regional memorization",
            "quiz_explain": (
                "Nail on the head! A high Site ICC means a channel behaves like a regional ZIP code across distant "
                "districts. Subtracting each tile's unlabeled mean removes that regional offset while preserving "
                "within-tile physical contrasts."
            ),
        },
        {
            "id": "4",
            "title": "Step 4 of 6 — Why 12 Plain Formulas Beat a 752,545-Parameter Neural Network (5 cm Soil Moisture)",
            "short": "Step 4: 12 Plain Stats Beat 752k Neural Net",
            "scenario": "uscrn_soil",
            "default_color_by": "channel",
            "default_channel": "co_db_n_mean",
            "gif": "02_village_grid_400x_zoom.gif",
            "png": "02_field_sharpness_10m_vs_200m.png",
            "secondary_gif": "03_twelve_numbers_across_seasons.gif",
            "secondary_png": "03_how_12_numbers_work.png",
            "story": (
                "Whenever someone hears 'deep learning versus hand-crafted math', they usually bet on the bigger neural "
                "network. We actually built and trained a `752,545`-parameter self-supervised neural sidecar on 2026 NISAR "
                "radar sequences — and put it head-to-head against **12 lines of plain arithmetic** (`NISAR_Stats_12D`: "
                "averages, seasonal spreads, a vegetation ratio, a slope correction, and 12-to-36-day ground stillness) "
                "on `12` NOAA USCRN stations with real sensors buried `5 cm` underground (`164` unfrozen overpasses).\n\n"
                "**The 12 plain numbers won on `11` of `12` stations!** Why? Standard self-supervised contrastive encoders "
                "rescale every output vector onto a unit sphere (length `= 1`), quietly erasing *absolute decibel brightness*. "
                "In soil physics, wet ground reflects a much stronger radar pulse than dry dirt because water raises the "
                "soil's dielectric constant. Preserving real physical units beat `752,545` learned parameters — and when "
                "paired with terrain and pre-overpass rainfall, split one `200 m` official pixel into **`400` farm-sized `10 m` cells** "
                "while cutting error below NASA's official `200 m` `L3_SME2` map on identical passes!"
            ),
            "try_now": (
                "1. You are now viewing `164` real 2026 radar overpasses across `12` USCRN stations (`Leave-One-Station-Out` cross-validation).\n"
                "2. In **Control 5 (Active Added-Number Streams)**, click `x` on **`MERRA-2 GWETTOP (Toggleable)`** right now! Watch the live `LOSO RMSE` table update — proving the gain stays strong even without modeled soil wetness.\n"
                "3. Try toggling off `NISAR L-Band Backscatter` vs `Causal Meteorology` to observe how radar calibrates static station offsets while pre-overpass rainfall tracks temporal swings."
            ),
            "verified": (
                "**Verified 120-Site Study (`H2.3`, `P2.4`, & `D5`):** `NISAR_Stats_12D` beat the `752,545`-parameter "
                "unit-norm neural encoder on **`11/12` stations** (`0.1061` vs `0.1319 m^3/m^3` mean station RMSE, "
                "Holm `p = 0.00391`). Retrospective multi-plugin fusion lowered mean station RMSE from `0.1249` to "
                "**`0.0893 m^3/m^3`** (`11/12`, Holm `p = 0.00293`; **`0.0941`** without modeled `GWETTOP`, exploratory `p_raw = 0.00098`; past-only "
                "meteorology alone scored `0.1012`). On identical quality-checked `bit-0` frames (`n = 70`), descriptive `10 m` "
                "pooled RMSE was **`0.0870`** vs `0.11745 m^3/m^3` for official `200 m` `L3_SME2` (`5/7` stations, exploratory `p = 0.51562`; `400` grid cells at `10 m` per `200 m` square)."
            ),
            "quiz_question": "Test Your Intuition: Why did our 752,545-parameter self-supervised radar encoder lose to 12 deterministic physics statistics on real 5 cm soil-moisture probes?",
            "quiz_options": [
                "Because 12 numbers use more memory than 752,545 parameters",
                "Because unit-sphere normalization erased absolute radar backscatter decibels — the physical signal of soil wetness",
                "Because soil moisture cannot be sensed by L-band radar",
            ],
            "quiz_answer": "Because unit-sphere normalization erased absolute radar backscatter decibels — the physical signal of soil wetness",
            "quiz_explain": (
                "Exactly! Unit-norm projection keeps direction on a sphere but throws away magnitude. For physical "
                "measurements like radar decibels or surface temperature, magnitude IS the measurement — so simple "
                "metric-preserving physics summaries beat a deep contrastive encoder cleanly."
            ),
        },
        {
            "id": "5",
            "title": "Step 5 of 6 — Reading 3D Forests & Marking Honest Limits (Where Science Says 'Not Yet')",
            "short": "Step 5: 3D Canopies & Honest Negatives",
            "scenario": "canopy_terrain",
            "default_color_by": "channel",
            "default_channel": "slope_deg_norm",
            "gif": "",
            "png": "04_what_worked_and_what_did_not.png",
            "secondary_gif": "07_monsoon_embedding_separation.gif",
            "secondary_png": "07_monsoon_embedding_separation.png",
            "story": (
                "An honest scientific map shows both the solid bridges and the cliffs where the road stops. "
                "First, the solid bridge: across `15` Indian forest landscapes (`5,224` `10 m` cells linked to NASA "
                "GEDI spaceborne laser footprints), bolting terrain slope/ruggedness and L-band cross-polarized radar "
                "(`HV` volume bounce off woody branches) beside frozen TESSERA improved within-site canopy-height "
                "ranking on **every single forest site (`15` of `15`, Holm `p = 0.00031`)**.\n\n"
                "Now, the equally valuable cliffs we documented across our `36` locked tests:\n"
                "- **Surface water (`JRC 1984-2024`, 48 sites):** Within-tile centring helped (`0.5808 -> 0.6014`, `31/48`), "
                "yet missed the 6-test Holm cutoff (`p_holm = 0.0522`).\n"
                "- **Nonlinear FiLM gating (`Level2HostFiLM`):** Hit the 500-iteration limit without converging on all `6` runs and never beat convex linear weights.\n"
                "- **Stale crop labels (`B = 2` sites):** Pairing `2021-22` crop surveys with `2026` radar degraded transfer (`0.173 -> 0.146`).\n"
                "- **Simpler baselines matter:** Feature-only baselines matched fused stacks on core monsoon (`0.236` vs `0.231`) and `GEDI RH100` site `rho` (`0.333` vs `0.327`), while frozen `2B-L` cut canopy RMSE (`8.06 -> 7.53 m`)."
            ),
            "try_now": (
                "1. Drag your mouse directly across the **2D Embedding Cloud** below to box-select a cluster of steep forested points vs flat cropland points.\n"
                "2. Scroll down to **Physical & Activity Fingerprint of Selected Points** to watch `slope_deg_norm`, `tri_norm`, and `alos_hv_db_norm` jump in real time.\n"
                "3. Switch **Control 1 (Study Scenario)** to `Surface Water Regimes (JRC)` to inspect the water transfer edge case yourself."
            ),
            "verified": (
                "**Verified 120-Site Study (`P2.3`, `P5.5-P5.6`, `P6.1-P6.6`):** `GEDI RH100` forest canopy height "
                "lifted mean within-site Spearman `rho` from `0.2153` to `0.3270` across **`15/15` sites** (Holm `p = 0.00031`; "
                "descriptive pooled `R^2` `0.1268 -> 0.3283`, RMSE `8.58 -> 7.53 m`). Across all `36` locked tests: "
                "`10/26` multi-sensor Holm wins + `1/4` `H2` win, `0` multi-sensor losses, and `0.0` scalar replay difference."
            ),
            "quiz_question": "Test Your Intuition: When we tested a more complex two-stage nonlinear FiLM gating adapter (`Level2HostFiLM`) against a simple convex linear readout on frozen TESSERA + GeoPlugins, what happened?",
            "quiz_options": [
                "FiLM doubled accuracy across all 36 tests",
                "FiLM failed to converge within 500 iterations on all 6 runs and did not beat the tiny convex linear readout",
                "FiLM required zero training labels",
            ],
            "quiz_answer": "FiLM failed to converge within 500 iterations on all 6 runs and did not beat the tiny convex linear readout",
            "quiz_explain": (
                "Right! Publishing honest negatives prevents the next lab from wasting compute chasing complexity "
                "that loses to a fast, 100%-convergent convex linear readout."
            ),
        },
        {
            "id": "6",
            "title": "Step 6 of 6 — Run Your Own Experiment, Edit the Python Live & Share the Visual Kit",
            "short": "Step 6: Edit Python Live & Press/Social Kit",
            "scenario": "uscrn_no_gwettop",
            "default_color_by": "channel",
            "default_channel": "log1p_rain_prev_72h",
            "gif": "03_twelve_numbers_across_seasons.gif",
            "png": "03_how_12_numbers_work.png",
            "secondary_gif": "05_geoplugin_3d_layer_assembly.gif",
            "secondary_png": "05_geoplugin_tile_boundary_stack.png",
            "story": (
                "You never truly own an idea until you take it apart and tweak the knobs yourself. Right now, the lab "
                "below is loaded on our strict **`D5` No-GWETTOP soil-moisture ablation**: zero modeled soil wetness, "
                "only real 2026 NISAR L-band statistics, terrain drainage, pre-overpass rainfall/VPD (`< floor(t_utc)`), "
                "and Landsat thermal.\n\n"
                "**Your turn to drive:**\n"
                "- Press **`Ctrl+.` / `⌘+.`** (or click **Show & Edit Python Code** at the top of the tab) to open every Python cell right inside your browser.\n"
                "- Try changing `Ridge(alpha=10.0)` to `alpha=1.0`, switching `PCA` to `t-SNE`, slicing points by top-25% rainfall (`Control 10`), or uploading your own `.csv`/`.json` export from Tab 2 (`Control 4` row).\n"
                "- Scroll to the **Visual & Animation Kit** at the bottom of this notebook to download every looping GIF and 300-DPI diagram for classrooms, news articles, and social media posts."
            ),
            "try_now": (
                "1. Drag **Control 10 (Focus Channel Percentile Slice)** to `[60, 100]` on `log1p_rain_prev_72h` to isolate the wettest post-rain overpasses.\n"
                "2. Switch **Control 3 (2D Projection Method)** to `t-SNE (Nonlinear Local Clusters)` to see local neighborhoods reorganize.\n"
                "3. Reveal the Python code (`Ctrl+.` / `⌘+.`) and edit any cell — because autorun is enabled, your browser WebAssembly CPU re-runs affected cells automatically!"
            ),
            "verified": (
                "**Verified `D5` No-GWETTOP Check & Open Reproducibility:** Dropping modeled `MERRA-2 GWETTOP` kept "
                "USCRN `5 cm` mean station RMSE at **`0.0941 m^3/m^3`** (vs `0.1249` frozen TESSERA baseline; pooled `0.1029`). "
                "All code, `.geoplugin.json` specs, 48-site Zenodo archive (`10.5281/zenodo.25704963`), and EarthArXiv "
                "preprints (`10.31223/X5FV7Q`, ATBD `10.31223/X51N89`) are open under `AGPL-3.0-or-later` / `CC BY 4.0`."
            ),
            "quiz_question": "Test Your Intuition: Why does the D5 sensitivity ablation restrict meteorology strictly to timestamps before the satellite overpass (< floor(t_utc)) and test removing modeled GWETTOP?",
            "quiz_options": [
                "To prevent future-time lookahead leakage and verify that gains do not depend on a hidden reanalysis soil-moisture product",
                "Because rainfall after an overpass makes satellites move faster",
                "To make the download files larger",
            ],
            "quiz_answer": "To prevent future-time lookahead leakage and verify that gains do not depend on a hidden reanalysis soil-moisture product",
            "quiz_explain": (
                "Exactly right! Causal timestamp alignment and ablating modeled proxies (like GWETTOP) are how "
                "you prove an operational physical pipeline works honestly without hidden shortcuts."
            ),
        },
    ]

    TUTORIAL_LESSONS_HI: dict[str, dict] = {
        "1": {
            "title": "चरण 1 / 6 — तरंग की लंबाई तय करती है कि उपग्रह क्या देख सकता है (मानसून बादल अवरोध)",
            "short": "चरण 1: तीन आँखें और मानसून बादल",
            "story": (
                "कल्पना कीजिए कि आप किसी कमरे के बाहर खड़े हैं और भीतर संगीत बज रहा है। तीखी ऊँची आवाज़ दीवार से टकराकर "
                "रुक जाती है, जबकि गहरी भारी बास तरंग दीवार के पार सीधी चली जाती है। तरंगों का यही नियम आसमान में घूम रहे "
                "हर उपग्रह पर लागू होता है।\n\n"
                "जून से अक्टूबर तक भारत के मानसून में साधारण कैमरे जैसे **Sentinel-2** बहुत छोटी प्रकाश तरंगों "
                "(`0.5-2.2 माइक्रोमीटर`) का उपयोग करते हैं — इसलिए घने बादलों के आगे तस्वीर सप्ताहों तक सफ़ेद हो जाती है। "
                "**Sentinel-1** `5.55 cm` का रडार भेजता है जो बादलों के पार तो जाता है, पर ऊपरी पत्तियों से टकराकर लौट आता है। "
                "**NASA-ISRO NISAR** और **ALOS** `24.2 cm` (लगभग एक स्कूल स्केल जितनी लंबी) L-बैंड तरंगों का उपयोग करते हैं — "
                "जो बादलों और ऊपरी पत्तियों दोनों के पार जाकर पेड़ों के तनों, खड़े पानी और ऊपरी `5 cm` गीली मिट्टी को महसूस करती हैं।"
            ),
            "try_now": (
                "1. नीचे **नियंत्रण 2 (Feature Space)** में `TESSERA v2.0 Alone` और `TESSERA + ChannelICCProjector GeoPlugins` के बीच बदलकर देखें।\n"
                "2. **Dual-Block Plugin Gain (`tau`)** स्लाइडर को `0.00` से `1.00` तक खिसकाएँ और देखें कि 2D बिंदु-मानचित्र और लाइव Macro-F1 स्कोर कैसे बढ़ते हैं।\n"
                "3. रंग चुनने वाले बॉक्स में `Ground-Truth Class` और `Focus Added Number (alos_rvi_l)` बदलकर देखें कि बिना धूप की तस्वीरों के भी रडार जंगल, खेती और पानी को कैसे अलग करता है।"
            ),
            "verified": (
                "**सत्यापित 120-क्षेत्र अध्ययन (`P5.2` व `P2.1`):** 48 भारतीय परीक्षण क्षेत्रों (`478,181` पिक्सेल) में पूर्ण "
                "`0-S2` मानसून बादल अवरोध के भीतर 22 मुफ़्त ऑल-वेदर अंक (`6.20 MiB` औसत प्रति `11 km` खंड) जोड़ने पर "
                "**48 में से 45 क्षेत्रों** में सटीकता बढ़ी (`0.1840 -> 0.2687`, पूल्ड `0.2754 -> 0.3730`, Holm `p = 0.00006`; "
                "केवल ढलान और सड़क से `+0.0527`)। मुख्य `2026 NISAR` ने **16 में से 15 क्षेत्रों** में सुधार किया (`0.1553 -> 0.2313`, Holm `p = 0.00037`)।"
            ),
            "quiz_question": "अपनी समझ जाँचें: जुलाई के घने मानसूनी बादलों के नीचे जलमग्न धान के खेत में कौन-सी तरंग बादलों और ऊपरी पत्तियों दोनों के पार जाकर गीली मिट्टी को महसूस करती है?",
            "quiz_options": [
                "Sentinel-2 सूर्य-प्रकाश कैमरा (0.5-2.2 माइक्रोमीटर)",
                "Sentinel-1 छोटी C-बैंड रडार तरंग (5.55 cm)",
                "NASA-ISRO NISAR व ALOS की लंबी L-बैंड रडार तरंग (24.2 cm)",
            ],
            "quiz_answer": "NASA-ISRO NISAR व ALOS की लंबी L-बैंड रडार तरंग (24.2 cm)",
            "quiz_explain": (
                "बिल्कुल सही! जिस तरह गहरी बास तरंग दीवार के पार निकल जाती है, वैसे ही 24.2 cm की लंबी L-बैंड तरंग "
                "बादल की बूँदों और छोटी पत्तियों के पार जाकर ऊपरी 5 cm गीली मिट्टी, खड़े पानी और तनों की सटीक जानकारी लाती है।"
            ),
        },
        "2": {
            "title": "चरण 2 / 6 — स्थिर विश्व मानचित्र पर नई भौतिक परतें जोड़ना (बिना बड़े AI को दोबारा ट्रेन किए)",
            "short": "चरण 2: स्थिर मानचित्र + प्लगइन परतें",
            "story": (
                "**TESSERA v2.0** जैसे आधुनिक भू-मॉडल पूरे वर्ष के उपग्रह डेटा को ज़मीन के हर `10 m × 10 m` वर्ग के लिए "
                "`128` स्थिर अंकों में सहेज देते हैं — मानो पूरी पृथ्वी का एक छपा हुआ एटलस तैयार हो। जब भी कोई नया उपग्रह "
                "लॉन्च होता है, सामान्य धारणा यही होती है कि बड़े GPU क्लस्टर पर पूरे AI मॉडल को फिर से ट्रेन करना होगा।\n\n"
                "हमने एक सीधा इंजीनियरिंग विकल्प परखा: **क्यों न स्थिर एटलस का एक भी वज़न न बदलें?** इसके बजाय ज़मीन की ढलान "
                "(`Copernicus GLO-30`), स्थानीय सतह ठंडक (`Landsat Thermal`), सड़कें (`OpenStreetMap`) और L-बैंड रडार "
                "(`NISAR`/`ALOS`) की पारदर्शी परतें ठीक उसी पूर्णांक `10 m` UTM ग्रिड पर साथ जोड़ दें और एक छोटा रैखिक रीडआउट फिट करें।"
            ),
            "try_now": (
                "1. नीचे **नियंत्रण 5 (Active Added-Number Streams)** में किसी भी डेटा स्रोत को `x` से हटाकर और जोड़कर देखें।\n"
                "2. नीचे **Which Active Added Numbers Helped TESSERA Most?** चार्ट में देखें कि किन भौतिक अंकों ने सबसे ज़्यादा योगदान दिया।\n"
                "3. **नियंत्रण 2** को `Selected Added Plugin Numbers Alone` और `TESSERA + ChannelICCProjector` के बीच बदलकर तुलना करें।"
            ),
            "verified": (
                "**सत्यापित 120-क्षेत्र अध्ययन (`P6.3` व लागत विवरण):** हल्के `28 MB` लैपटॉप मॉडल (`TESSERA 2B-S`) के साथ "
                "`32` बिना-खाते भौतिक व सड़क अंक (`19.68 MiB` औसत प्रति टाइल) जोड़ने पर **48 में से 44 भारतीय क्षेत्रों** में सुधार हुआ "
                "(`0.3537 -> 0.3798`, पूल्ड `0.5216 -> 0.6057`, Holm `p = 0.00006`)। तैयार `.safetensors` मॉडल फ़ाइलें केवल **`3.7 से 13.1 KB`** "
                "की होती हैं और ऑफ़लाइन फ़ोन पर `1 मिलीसेकंड` से कम में चलती हैं।"
            ),
            "quiz_question": "अपनी समझ जाँचें: स्थिर TESSERA v2.0 के साथ प्रशिक्षित स्व-निहित GeoPlugin रीडआउट फ़ाइल (`.safetensors`) का आकार कितना होता है?",
            "quiz_options": [
                "लगभग 4 से 8 गीगाबाइट (क्लाउड GPU चाहिए)",
                "लगभग 250 मेगाबाइट (वर्कस्टेशन चाहिए)",
                "3.7 से 13.1 किलोबाइट (एक फ़ोन फ़ोटो से भी छोटी, ऑफ़लाइन < 1 ms में चलती है)",
            ],
            "quiz_answer": "3.7 से 13.1 किलोबाइट (एक फ़ोन फ़ोटो से भी छोटी, ऑफ़लाइन < 1 ms में चलती है)",
            "quiz_explain": (
                "सही उत्तर! चूँकि बड़ा मुख्य मॉडल पूरी तरह स्थिर रहता है, किसी भी कार्य के लिए केवल एक छोटी (3.7–13.1 KB) "
                "रैखिक वज़न फ़ाइल सहेजनी और साझा करनी होती है।"
            ),
        },
        "3": {
            "title": "चरण 3 / 6 — क्षेत्रीय शॉर्टकट का जाल: भूगोल मशीन लर्निंग को कैसे धोखा देता है (Site ICC)",
            "short": "चरण 3: क्षेत्रीय शॉर्टकट (ICC)",
            "story": (
                "यहाँ एक सूक्ष्म त्रुटि है जो अनेक भू-स्थानिक AI मॉडलों को चुपचाप बिगाड़ देती है। मान लीजिए आप ठंडे पंजाब/असम "
                "और गर्म कच्छ के कच्चे सतही तापमान (`lst_k_mean_norm`) पर मॉडल ट्रेन करते हैं। मॉडल फ़सल के वाष्पीकरण की "
                "स्थानीय ठंडक सीखने के बजाय एक आसान शॉर्टकट रट लेता है: *'गर्म मतलब कच्छ, ठंडा मतलब पंजाब।'* नए ज़िले में जाते ही यह नियम टूट जाता है।\n\n"
                "**बिना एक भी लेबल देखे** इस शॉर्टकट को कैसे पकड़ें? **Site ICC** मापता है कि किसी अंक का कितना अंतर अलग-अलग "
                "क्षेत्रों के *बीच* है बनाम एक ही टाइल के *भीतर*। क्षेत्रीय तापमान का `ICC = 0.836` (लगभग शुद्ध क्षेत्रीय जलवायु) है, "
                "जबकि `210 m` स्थानीय ठंडक (`lst_local_anom_mean`) का `ICC = 0.00012` (शुद्ध स्थानीय भौतिकी) है। "
                "**ChannelICCProjector** केवल `ICC >= 0.50` वाले अंकों से हर टाइल का बिना-लेबल औसत घटाता है, जिससे स्थानीय भौतिकी सुरक्षित रहती है।"
            ),
            "try_now": (
                "1. नीचे **Site-ICC Audit** बार चार्ट में लाल डैश रेखा (`0.50`) देखें: नारंगी पट्टियाँ टाइल-केंद्रित होती हैं और हरी पट्टियाँ ज्यों की त्यों रहती हैं।\n"
                "2. **ChannelICCProjector Threshold** स्लाइडर को `0.90` से `0.35` तक खिसकाकर प्रभाव देखें।\n"
                "3. **नियंत्रण 9** में `lst_local_anom_mean` और `lst_k_mean_norm` बदलकर 2D मानचित्र में अंतर देखें।"
            ),
            "verified": (
                "**सत्यापित 120-क्षेत्र अध्ययन (`P3.1`, `P4.3` व ईमानदार सीमा):** बिना-केंद्रित मोटे मौसम/ऊँचाई डेटा (`ICC >= 0.78`) ने "
                "F1 को `0.3188` से गिराकर `0.1957` कर दिया था, जिसे टाइल-केंद्रित करने ने `+0.1122` सुधारा (`0.1957 -> 0.3079`, `13/16` क्षेत्र, Holm `p = 0.01016`)। "
                "**ईमानदार टिप्पणी:** `2B-S` WorldCover पर बिना-प्रोजेक्ट प्लगइन अकेले ही `87%` लाभ (`+0.0227`) दे देते हैं, जबकि अतिरिक्त ICC सुधार (`+0.0034`, `p_raw = 0.114`) अनिश्चित है।"
            ),
            "quiz_question": "अपनी समझ जाँचें: बिना कोई लेबल देखे, 48 भारतीय क्षेत्रों में किसी तापमान चैनल का Site ICC = 0.84 आता है। यह किस बात की चेतावनी देता है?",
            "quiz_options": [
                "उपग्रह सेंसर खराब है और खाली मान दे रहा है",
                "इस अंक का 84% अंतर अलग-अलग क्षेत्रों/राज्यों के बीच है न कि एक ही क्षेत्र के भीतर — इससे क्षेत्रीय रटंत का जोखिम है",
                "हर क्षेत्र के 84% पिक्सेल पानी हैं",
            ],
            "quiz_answer": "इस अंक का 84% अंतर अलग-अलग क्षेत्रों/राज्यों के बीच है न कि एक ही क्षेत्र के भीतर — इससे क्षेत्रीय रटंत का जोखिम है",
            "quiz_explain": (
                "बिल्कुल ठीक! उच्च Site ICC बताता है कि वह अंक क्षेत्रीय पते की तरह काम कर रहा है। हर टाइल का अपना औसत "
                "घटाने से क्षेत्रीय झुकाव हटता है और भीतर का असली भौतिक अंतर बना रहता है।"
            ),
        },
        "4": {
            "title": "चरण 4 / 6 — 12 सरल गणितीय सूत्र 7,52,545-पैरामीटर वाले न्यूरल मॉडल से बेहतर क्यों रहे (5 cm मिट्टी की नमी)",
            "short": "चरण 4: 12 सूत्र बनाम 752k मॉडल",
            "story": (
                "अक्सर लोग मान लेते हैं कि बड़ा डीप-लर्निंग मॉडल हमेशा सरल गणित से जीतता है। हमने स्वयं 2026 NISAR रडार "
                "श्रृंखलाओं पर `7,52,545`-पैरामीटर वाला न्यूरल एनकोडर ट्रेन किया — और उसकी सीधी तुलना **12 सरल गणितीय सारांशों** "
                "(`NISAR_Stats_12D`: औसत, मौसमी उतार-चढ़ाव, वनस्पति अनुपात, ढलान सुधार और 12–36 दिन की ज़मीनी स्थिरता) से की, "
                "ज़मीन में `5 cm` नीचे गड़े `12` वास्तविक USCRN सेंसर स्टेशनों (`164` पास) पर।\n\n"
                "**12 में से 11 स्टेशनों पर 12 सरल अंक जीत गए!** क्यों? सामान्य कॉन्ट्रास्टिव न्यूरल नेटवर्क हर वेक्टर को "
                "इकाई गोले (लंबाई `= 1`) पर दबा देते हैं, जिससे *वास्तविक डेसिबल तीव्रता* मिट जाती है। गीली मिट्टी में पानी का "
                "डाइइलेक्ट्रिक गुणांक अधिक होने से रडार परावर्तन स्पष्ट रूप से बढ़ता है। वास्तविक भौतिक इकाइयाँ बचाकर, ढलान व "
                "पूर्व-वर्षा जोड़ने पर `10 m` ग्रिड ने एक `200 m` आधिकारिक पिक्सेल को **`400` खेत-स्तरीय खानों** में अलग किया और "
                "त्रुटि को आधिकारिक NASA `L3_SME2` से भी कम कर दिया।"
            ),
            "try_now": (
                "1. नीचे 12 USCRN स्टेशनों के `164` वास्तविक 2026 रडार पास लोड हैं (`Leave-One-Station-Out` सत्यापन)।\n"
                "2. **नियंत्रण 5** में **`MERRA-2 GWETTOP (Toggleable)`** को `x` से हटाएँ और लाइव `LOSO RMSE` देखें — बिना मॉडल नमी के भी त्रुटि बहुत कम रहती है।\n"
                "3. `NISAR L-Band Backscatter` और `Causal Meteorology` को बारी-बारी चालू/बंद करके दोनों की भूमिका देखें।"
            ),
            "verified": (
                "**सत्यापित 120-क्षेत्र अध्ययन (`H2.3`, `P2.4` व `D5`):** `NISAR_Stats_12D` ने **11/12 स्टेशनों** पर `752,545`-पैरामीटर "
                "न्यूरल मॉडल को हराया (`0.1061` बनाम `0.1319 m^3/m^3`, Holm `p = 0.00391`)। मल्टी-सेंसर संयोजन ने औसत स्टेशन RMSE "
                "को `0.1249` से **`0.0893 m^3/m^3`** किया (`11/12`, Holm `p = 0.00293`; बिना `GWETTOP` के **`0.0941`**, अन्वेषी `p_raw = 0.00098`)। समान गुणवत्ता "
                "`bit-0` फ़्रेम (`n = 70`) पर `10 m` पूल्ड त्रुटि **`0.0870`** रही बनाम आधिकारिक `200 m` `L3_SME2` की `0.11745 m^3/m^3` (`5/7` स्टेशन, अन्वेषी `p = 0.51562`)।"
            ),
            "quiz_question": "अपनी समझ जाँचें: वास्तविक 5 cm मिट्टी-नमी सेंसरों पर 7,52,545-पैरामीटर वाला न्यूरल एनकोडर 12 सरल भौतिक अंकों से क्यों हार गया?",
            "quiz_options": [
                "क्योंकि 12 अंक 7,52,545 पैरामीटर से अधिक मेमोरी लेते हैं",
                "क्योंकि इकाई-गोला नॉर्मलाइज़ेशन ने रडार की वास्तविक डेसिबल तीव्रता मिटा दी — जो मिट्टी की नमी का असली भौतिक संकेत है",
                "क्योंकि L-बैंड रडार मिट्टी की नमी नहीं माप सकता",
            ],
            "quiz_answer": "क्योंकि इकाई-गोला नॉर्मलाइज़ेशन ने रडार की वास्तविक डेसिबल तीव्रता मिटा दी — जो मिट्टी की नमी का असली भौतिक संकेत है",
            "quiz_explain": (
                "बिल्कुल सही! इकाई-गोले पर प्रक्षेपण दिशा तो बचाता है, पर परिमाण (डेसिबल मान) हटा देता है — और रडार भौतिकी "
                "में वही परिमाण गीली और सूखी मिट्टी का मुख्य अंतर बताता है।"
            ),
        },
        "5": {
            "title": "चरण 5 / 6 — 3D जंगल की ऊँचाई और ईमानदार सीमाएँ (जहाँ विज्ञान 'अभी नहीं' कहता है)",
            "short": "चरण 5: 3D जंगल और ईमानदार सीमाएँ",
            "story": (
                "विश्वसनीय विज्ञान केवल सफलताएँ नहीं दिखाता — वह साफ़ बताता है कि कौन-सी सीमाएँ अभी बाकी हैं। "
                "पहले पुष्ट परिणाम: `15` भारतीय वन क्षेत्रों (`5,224` `10 m` NASA GEDI लेज़र सेल) में ढलान व L-बैंड क्रॉस-पोल "
                "रडार (`HV`) जोड़ने पर **सभी 15 के 15 वन क्षेत्रों** में भीतर-साइट ऊँचाई रैंकिंग बेहतर हुई (`Holm p = 0.00031`)।\n\n"
                "अब उतनी ही ज़रूरी चार ईमानदार सीमाएँ:\n"
                "- **सतही जल (`JRC 1984-2024`, 48 क्षेत्र):** टाइल-केंद्रित करने से `31/48` क्षेत्र सुधरे, पर 6-परीक्षण Holm सीमा (`p_holm = 0.0522`) पार नहीं हुई।\n"
                "- **गैर-रैखिक FiLM गेटिंग (`Level2HostFiLM`):** 500 चरणों में 6 में से 0 बार अभिसरित हुआ और रैखिक वज़नों से पीछे रहा।\n"
                "- **पुराने फ़सल लेबल (`B = 2` क्षेत्र):** 2026 रडार पर 2021–22 फ़सल सर्वे लगाने से प्रदर्शन गिरा (`0.173 -> 0.146`)।\n"
                "- **सरल बेसलाइन:** मुख्य मानसून (`0.236` बनाम `0.231`) और वन रैंकिंग (`0.333` बनाम `0.327`) पर केवल भौतिक अंक भी मज़बूत रहे, जबकि `2B-L` ने वन RMSE (`8.06 -> 7.53 m`) घटाया।"
            ),
            "try_now": (
                "1. नीचे 2D मानचित्र पर माउस खींचकर ढलान वाले वन बिंदुओं का एक समूह चुनें।\n"
                "2. नीचे **Physical & Activity Fingerprint** चार्ट में देखें कि `slope_deg_norm`, `tri_norm` और `alos_hv_db_norm` एक साथ कैसे उभरते हैं।\n"
                "3. **नियंत्रण 1** में `Surface Water Regimes (JRC)` चुनकर जल मानचित्रण का मामला स्वयं जाँचें।"
            ),
            "verified": (
                "**सत्यापित 120-क्षेत्र अध्ययन (`P2.3`, `P5.5–P5.6`, `P6.1–P6.6`):** `GEDI RH100` वन ऊँचाई में Spearman `rho` "
                "`0.2153` से `0.3270` बढ़ा (**15/15 क्षेत्र**, Holm `p = 0.00031`; पूल्ड `R^2` `0.1268 -> 0.3283`)। "
                "सभी `36` लॉक परीक्षणों में: `10/26` मल्टी-सेंसर Holm जीत + `1/4` `H2` जीत, `0` नुकसान, `0.0` रिप्ले अंतर।"
            ),
            "quiz_question": "अपनी समझ जाँचें: जब अधिक जटिल दो-चरणीय गैर-रैखिक FiLM मॉडल की तुलना सरल रैखिक रीडआउट से की गई, तो क्या हुआ?",
            "quiz_options": [
                "FiLM ने सभी 36 परीक्षणों में सटीकता दोगुनी कर दी",
                "FiLM 500 चरणों में सभी 6 परीक्षणों पर अभिसरित नहीं हुआ और सरल रैखिक रीडआउट से बेहतर नहीं निकला",
                "FiLM को किसी प्रशिक्षण डेटा की ज़रूरत नहीं थी",
            ],
            "quiz_answer": "FiLM 500 चरणों में सभी 6 परीक्षणों पर अभिसरित नहीं हुआ और सरल रैखिक रीडआउट से बेहतर नहीं निकला",
            "quiz_explain": (
                "सही! ईमानदार नकारात्मक परिणाम प्रकाशित करने से अन्य शोध टीमों का समय और कंप्यूट संसाधन बचते हैं।"
            ),
        },
        "6": {
            "title": "चरण 6 / 6 — अपना प्रयोग स्वयं चलाएँ, लाइव Python बदलें और विज़ुअल किट साझा करें",
            "short": "चरण 6: लाइव Python और मीडिया किट",
            "story": (
                "किसी भी वैज्ञानिक विचार की सच्ची समझ तब बनती है जब आप उसके पैरामीटर स्वयं बदलकर देखते हैं। अभी नीचे का लैब "
                "हमारे सख्त **`D5` No-GWETTOP** परीक्षण पर सेट है: कोई मॉडल की गई मिट्टी-नमी नहीं, केवल वास्तविक 2026 NISAR "
                "रडार अंक, ढलान, ओवरपास से पहले की वर्षा/VPD (`< floor(t_utc)`) और Landsat थर्मल डेटा।\n\n"
                "**अब आपकी बारी:**\n"
                "- **`Ctrl+.` / `⌘+.`** दबाएँ (या ऊपर **Python कोड देखें और संपादित करें** बटन चुनें) और ब्राउज़र में ही हर Python सेल देखें।\n"
                "- `Ridge(alpha=10.0)` को बदलकर देखें, `PCA` को `t-SNE` करें, या टैब 2 से अपनी `.csv`/`.json` फ़ाइल अपलोड करें — autorun चालू है, इसलिए हर बदलाव तुरंत दोबारा चलेगा!\n"
                "- सबसे नीचे **विज़ुअल और एनिमेशन किट** खोलकर सभी 6 GIF और 7 उच्च-गुणवत्ता PNG लेखों, कक्षाओं व सोशल मीडिया के लिए डाउनलोड करें।"
            ),
            "try_now": (
                "1. **नियंत्रण 10** में `log1p_rain_prev_72h` को `[60, 100]` प्रतिशत पर खिसकाकर भारी वर्षा के बाद के पास अलग करें।\n"
                "2. **नियंत्रण 3** को `t-SNE (Nonlinear Local Clusters)` पर बदलें और स्थानीय समूहों को बनते देखें।\n"
                "3. `Ctrl+.` / `⌘+.` दबाकर कोई भी Python सेल संपादित करें — आपका ब्राउज़र CPU बदलाव को अपने-आप चला देगा।"
            ),
            "verified": (
                "**सत्यापित `D5` No-GWETTOP जाँच व खुला शोध:** `MERRA-2 GWETTOP` हटाने पर भी USCRN 5 cm औसत स्टेशन RMSE "
                "**`0.0941 m^3/m^3`** रहा (स्थिर TESSERA `0.1249` से काफ़ी कम)। सभी कोड, `.geoplugin.json`, 48-साइट Zenodo "
                "डेटा (`10.5281/zenodo.25704963`) और EarthArXiv शोध पत्र (`10.31223/X5FV7Q`, ATBD `10.31223/X51N89`) `AGPL-3.0-or-later` / `CC BY 4.0` पर खुले हैं।"
            ),
            "quiz_question": "अपनी समझ जाँचें: D5 परीक्षण में मौसम डेटा को सख्ती से उपग्रह ओवरपास से पहले (< floor(t_utc)) तक सीमित क्यों रखा गया और GWETTOP हटाकर क्यों जाँचा गया?",
            "quiz_options": [
                "भविष्य के डेटा लीकेज को रोकने और यह सिद्ध करने के लिए कि परिणाम किसी छिपे मॉडल नमी उत्पाद पर निर्भर नहीं हैं",
                "ताकि उपग्रह अधिक तेज़ी से घूमे",
                "ताकि डाउनलोड फ़ाइलें बड़ी बनें",
            ],
            "quiz_answer": "भविष्य के डेटा लीकेज को रोकने और यह सिद्ध करने के लिए कि परिणाम किसी छिपे मॉडल नमी उत्पाद पर निर्भर नहीं हैं",
            "quiz_explain": (
                "बिल्कुल सही! समय-सीमा का सख्त पालन और वैकल्पिक मॉडल परतों को हटाकर परीक्षण करना ही विश्वसनीय विज्ञान की पहचान है।"
            ),
        },
    }

    SCENARIO_TO_DEFAULT_LESSON: dict[str, str] = {
        "monsoon_0s2": "1",
        "worldcover_2bs": "2",
        "thermal_icc": "3",
        "uscrn_soil": "4",
        "canopy_terrain": "5",
        "jrc_water": "5",
        "uscrn_no_gwettop": "6",
    }

    CHANNEL_ALIASES_BILINGUAL: dict[str, tuple[str, str]] = {
        "lst_k_mean_norm": ("Annual Average Surface Heat (Regional)", "वार्षिक औसत सतही तापमान (क्षेत्रीय)"),
        "lst_k_p90_norm": ("Peak Hot-Season Surface Heat (Regional)", "गर्मी का चरम सतही तापमान (क्षेत्रीय)"),
        "lst_k_iqr_norm": ("Seasonal Temperature Swing", "मौसमी तापमान उतार-चढ़ाव"),
        "lst_local_anom_mean": ("Local Evaporative Cooling (210 m)", "स्थानीय वाष्पीकरण ठंडक (210 m)"),
        "lst_local_anom_p90": ("Peak Local Cooling Contrast (210 m)", "चरम स्थानीय ठंडक अंतर (210 m)"),
        "emis_b10_mean_norm": ("Thermal Surface Emissivity", "सतही ऊष्मा उत्सर्जन"),
        "emis_b10_std_norm": ("Seasonal Emissivity Change", "मौसमी उत्सर्जन बदलाव"),
        "lst_unc_k_mean_norm": ("Thermal Sensor Uncertainty", "तापमान मापन अनिश्चितता"),
        "clear_obs_frac": ("Clear-Sky Thermal Pass Share", "साफ़ आकाश थर्मल पास अनुपात"),
        "has_valid_thermal_flag": ("Valid Thermal Data Check", "वैध थर्मल डेटा जाँच"),
        "slope_deg_norm": ("Hill Slope Steepness", "ज़मीन की ढलान"),
        "aspect_sin": ("East–West Slope Facing", "पूर्व–पश्चिम ढलान दिशा"),
        "aspect_cos": ("North–South Slope Facing", "उत्तर–दक्षिण ढलान दिशा"),
        "tpi_50m_norm": ("Local Ridge / Bund Position (50 m)", "सूक्ष्म टीला / मेड़ स्थिति (50 m)"),
        "tpi_300m_norm": ("Hillslope vs Valley Position (300 m)", "पहाड़ी ढलान बनाम घाटी (300 m)"),
        "tpi_1000m_norm": ("Watershed Basin Relief (1 km)", "जलग्रहण बेसिन उभार (1 km)"),
        "tri_norm": ("Terrain Surface Roughness", "ज़मीन का खुरदरापन"),
        "twi_proxy_norm": ("Drainage & Wetness Accumulation", "जल-जमाव और नमी ढलान"),
        "road_presence_10m": ("Road Presence on 10 m Cell", "10 m सेल पर सड़क उपस्थिति"),
        "traffic_cap_density_50m": ("Immediate Street Density (50 m)", "नज़दीकी गली-सड़क घनत्व (50 m)"),
        "traffic_cap_density_250m": ("Neighborhood Road Density (250 m)", "आसपास का सड़क घनत्व (250 m)"),
        "traffic_cap_density_1000m": ("Town / Urban Transport Density (1 km)", "शहरी / कस्बाई सड़क घनत्व (1 km)"),
        "log_dist_major_arterial_norm": ("Distance to Major Highway", "मुख्य राजमार्ग से दूरी"),
        "intersection_density_250m": ("Street Intersection Density (250 m)", "चौराहा / मोड़ घनत्व (250 m)"),
        "rail_corridor_density_250m": ("Railway Corridor Density (250 m)", "रेल मार्ग घनत्व (250 m)"),
        "network_query_valid_flag": ("Road Map Coverage Check", "सड़क मानचित्र डेटा वैधता"),
        "alos_hh_db_norm": ("L-Band Direct Radar Bounce (HH)", "L-बैंड सीधा रडार परावर्तन (HH)"),
        "alos_hv_db_norm": ("L-Band Woody Branch Bounce (HV)", "L-बैंड शाखा परावर्तन (HV)"),
        "alos_rvi_l": ("L-Band Radar Vegetation Density", "L-बैंड रडार वनस्पति घनत्व"),
        "alos_hh_minus_hv_norm": ("Flat Surface vs Leafy Volume Ratio", "समतल सतह बनाम वनस्पति अनुपात"),
        "alos_local_anom_210m": ("Local 210 m Radar Structure Contrast", "स्थानीय 210 m रडार संरचना अंतर"),
        "valid_alos_flag": ("L-Band Radar Coverage Check", "L-बैंड रडार कवरेज वैधता"),
        "co_db_n_mean": ("NISAR Direct Radar Bounce Mean (Wet Soil)", "NISAR औसत सीधा रडार परावर्तन (गीली मिट्टी)"),
        "co_db_n_std": ("NISAR Direct Bounce Seasonal Swing", "NISAR सीधा परावर्तन मौसमी बदलाव"),
        "cross_db_n_mean": ("NISAR Woody Branch Bounce Mean (HVHV)", "NISAR औसत शाखा परावर्तन (HVHV)"),
        "cross_db_n_std": ("NISAR Seasonal Canopy Growth Swing", "NISAR मौसमी फ़सल वृद्धि बदलाव"),
        "rvi_l_mean": ("NISAR L-Band Vegetation Density Mean", "NISAR औसत L-बैंड वनस्पति घनत्व"),
        "rvi_l_std": ("NISAR Vegetation Growth Swing", "NISAR वनस्पति वृद्धि बदलाव"),
        "rtc_n_mean": ("Hill-Slope Radar Brightness Correction", "पहाड़ी ढलान रडार संतुलन सुधार"),
        "split_db_n_mean": ("Dual-Frequency Sub-Band Shift", "द्वि-आवृत्ति उप-बैंड अंतर"),
        "coh_median": ("Typical 12–36 Day Ground Stillness", "सामान्य 12–36 दिन ज़मीनी स्थिरता"),
        "coh_iqr": ("Ground Stillness Seasonal Spread", "ज़मीनी स्थिरता का मौसमी फैलाव"),
        "coh_min": ("Sharpest Sudden Field Disturbance", "अचानक खेत बदलाव / जुताई संकेत"),
        "coh_valid_frac": ("Usable Repeat-Pass Pair Share", "उपयोगी 12-दिन पास अनुपात"),
        "log1p_rain_prev_24h": ("Rainfall in Previous 24 Hours", "पिछले 24 घंटों की वर्षा"),
        "log1p_rain_prev_72h": ("Rainfall in Previous 3 Days (72 h)", "पिछले 3 दिनों (72 घंटे) की वर्षा"),
        "log1p_rain_prev_7d": ("Rainfall in Previous 7 Days", "पिछले 7 दिनों की वर्षा"),
        "log1p_rain_prev_30d": ("Rainfall in Previous 30 Days", "पिछले 30 दिनों की वर्षा"),
        "t2m_overpass_norm": ("Air Temperature Before Overpass (2 m)", "ओवरपास से पहले हवा का तापमान"),
        "vpd_overpass_norm": ("Air Drying Pull Before Overpass (VPD)", "हवा का शुष्कता खिंचाव (VPD)"),
        "vpd_prev_7d_mean_norm": ("7-Day Average Air Drying Pull (VPD)", "पिछले 7 दिनों का औसत शुष्कता खिंचाव"),
        "gwettop_overpass": ("Modeled Topsoil Wetness (MERRA-2)", "मॉडल की गई ऊपरी मिट्टी नमी (वैकल्पिक)"),
        "lst_causal_k_norm": ("Pre-Overpass Surface Heat (Landsat)", "ओवरपास से पहले का सतही तापमान"),
        "lst_causal_lag_norm": ("Days Since Clear Thermal Pass", "पिछले साफ़ थर्मल पास से अंतराल"),
        "lst_causal_valid": ("Pre-Overpass Thermal Availability", "पूर्व-ओवरपास थर्मल उपलब्धता"),
    }

    def channel_alias(name: str, is_hi: bool = False, include_code: bool = True) -> str:
        pair = CHANNEL_ALIASES_BILINGUAL.get(name)
        friendly = pair[1] if (pair and is_hi) else (pair[0] if pair else name.replace("_", " ").title())
        return f"{friendly} ({name})" if include_code else friendly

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
        MEDIA_ASSETS,
        SCENARIO_SPECS,
        SCENARIO_TO_DEFAULT_LESSON,
        TUTORIAL_LESSONS,
        TUTORIAL_LESSONS_HI,
        channel_alias,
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
        import inspect

        _lr_reg = {"alpha": 1.0 / 1.5} if "alpha" in inspect.signature(LogisticRegression).parameters else {"C": 1.5}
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
                clf_b = LogisticRegression(**_lr_reg, max_iter=1000, class_weight="balanced", random_state=42)
                clf_b.fit(z_tr, targets[tr_i])
                oof_base[te_i] = clf_b.predict(z_te)

                clf_f = LogisticRegression(**_lr_reg, max_iter=1000, class_weight="balanced", random_state=42)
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
                clf_full = LogisticRegression(**_lr_reg, max_iter=1000, class_weight="balanced", random_state=42)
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
def _(SCENARIO_TO_DEFAULT_LESSON, TUTORIAL_LESSONS, mo):
    def get_initial_query_params() -> dict[str, str]:
        if mo.app_meta().mode == "script":
            return {}
        try:
            qp = mo.query_params()
            out: dict[str, str] = {}
            for k in ("lang", "lesson", "scenario", "mode", "icc_filter", "color_by", "channel"):
                v = qp.get(k)
                if isinstance(v, list) and v:
                    out[k] = str(v[0])
                elif isinstance(v, str) and v:
                    out[k] = v
            return out
        except Exception:
            return {}

    def resolve_media_url(filename: str) -> str:
        """Resolve static media URL cleanly across GitHub Pages WASM, localhost, and local marimo edit."""
        if not filename:
            return ""
        loc = mo.notebook_location()
        if loc is not None:
            loc_s = str(loc)
            if loc_s.startswith("http://") or loc_s.startswith("https://"):
                return f"{loc_s.rstrip('/')}/public/media/{filename}"
        return f"public/media/{filename}"

    initial_qp = get_initial_query_params()
    init_lang = "hi" if initial_qp.get("lang", "").lower() == "hi" else "en"
    valid_lesson_ids = {item["id"] for item in TUTORIAL_LESSONS}
    qp_lesson = initial_qp.get("lesson", "")
    if qp_lesson in valid_lesson_ids:
        init_lesson_id = qp_lesson
    else:
        init_lesson_id = SCENARIO_TO_DEFAULT_LESSON.get(
            initial_qp.get("scenario", "monsoon_0s2"),
            "1",
        )

    lang_picker = mo.ui.dropdown(
        options={"English": "en", "हिन्दी (Hindi)": "hi"},
        value="हिन्दी (Hindi)" if init_lang == "hi" else "English",
        label="Language / भाषा",
    )
    show_tutorial_toggle = mo.ui.switch(
        value=True,
        label="Show Guided Tutorial & Visuals / ट्यूटोरियल दिखाएँ",
    )

    return (
        get_initial_query_params,
        init_lang,
        init_lesson_id,
        initial_qp,
        lang_picker,
        resolve_media_url,
        show_tutorial_toggle,
    )


@app.cell(hide_code=True)
def _(TUTORIAL_LESSONS, TUTORIAL_LESSONS_HI, init_lesson_id, lang_picker, mo, show_tutorial_toggle):
    active_lang = lang_picker.value
    is_hi = active_lang == "hi"
    lesson_options = {
        (TUTORIAL_LESSONS_HI[item["id"]]["title"] if is_hi else item["title"]): item["id"]
        for item in TUTORIAL_LESSONS
    }
    lesson_id_to_title = {v: k for k, v in lesson_options.items()}
    lesson_picker = mo.ui.dropdown(
        options=lesson_options,
        value=lesson_id_to_title[init_lesson_id],
        label=(
            "चरण-दर-चरण इंटरैक्टिव ट्यूटोरियल — पाठ चुनें"
            if is_hi
            else "Interactive Step-by-Step Tutorial — Choose a Lesson"
        ),
        full_width=True,
    )

    intro_md = (
        """
        # GeoPlugin और NISAR-TESSERA: चरण-दर-चरण इंटरैक्टिव ट्यूटोरियल और लाइव लैब

        **सब कुछ आपके अपने ब्राउज़र के WebAssembly CPU पर अपने-आप चलता है** — कोई सर्वर अपलोड नहीं, कोई GPU आवश्यक नहीं। नीचे **6-चरणीय इंटरैक्टिव ट्यूटोरियल** से पूरा शोध समझें, सत्यापित 120-क्षेत्र डेटा पर लाइव प्रयोग करें, या कभी भी **`Ctrl+.` / `⌘+.`** दबाकर Python कोड देखें और संपादित करें।
        """
        if is_hi
        else """
        # GeoPlugin & NISAR-TESSERA: Interactive Step-by-Step Tutorial & Live Embedding Lab

        **Everything runs automatically on your own browser's WebAssembly CPU** — zero server uploads, zero GPU needed. Follow the **6-step interactive tutorial** below to build real physical intuition from first principles, test your understanding with live experiments on our verified 120-site data, or press **`Ctrl+.` / `⌘+.`** anytime to reveal and edit every Python cell live.
        """
    )

    intro_header = mo.vstack(
        [
            mo.md(intro_md),
            mo.hstack([lang_picker, show_tutorial_toggle], justify="start", align="center", gap=1.5, wrap=True),
            lesson_picker,
        ],
        gap=0.55,
    )
    intro_header
    return active_lang, intro_header, is_hi, lesson_picker


@app.cell(hide_code=True)
def _(TUTORIAL_LESSONS, TUTORIAL_LESSONS_HI, is_hi, lesson_picker, mo, resolve_media_url, show_tutorial_toggle):
    base_lesson = next(
        (item for item in TUTORIAL_LESSONS if item["id"] == lesson_picker.value),
        TUTORIAL_LESSONS[0],
    )
    active_lesson = (
        {**base_lesson, **TUTORIAL_LESSONS_HI[base_lesson["id"]]}
        if is_hi and base_lesson["id"] in TUTORIAL_LESSONS_HI
        else base_lesson
    )

    quiz_radio = mo.ui.radio(
        options=active_lesson["quiz_options"],
        label=active_lesson["quiz_question"],
    )

    primary_media_file = active_lesson["gif"] or active_lesson["png"]
    primary_media_src = resolve_media_url(primary_media_file)
    png_src = resolve_media_url(active_lesson["png"])
    gif_src = resolve_media_url(active_lesson["gif"]) if active_lesson["gif"] else ""

    dl_gif_lbl = "एनिमेटेड GIF डाउनलोड करें" if is_hi else "Download Animated GIF"
    dl_png_lbl = "300-DPI PNG डाउनलोड करें" if is_hi else "Download 300-DPI PNG"
    dl_bonus_lbl = "अतिरिक्त GIF एनिमेशन" if is_hi else "Bonus Animation GIF"
    share_lbl = "साझा करने योग्य विज़ुअल (AGPL-3.0):" if is_hi else "Shareable Visual (AGPL-3.0):"

    dl_links: list[str] = []
    if gif_src:
        dl_links.append(f'<a href="{gif_src}" download="{active_lesson["gif"]}" target="_blank" rel="noopener">{dl_gif_lbl}</a>')
    if png_src:
        dl_links.append(f'<a href="{png_src}" download="{active_lesson["png"]}" target="_blank" rel="noopener">{dl_png_lbl}</a>')
    if active_lesson.get("secondary_gif"):
        sec_gif_src = resolve_media_url(active_lesson["secondary_gif"])
        dl_links.append(f'<a href="{sec_gif_src}" download="{active_lesson["secondary_gif"]}" target="_blank" rel="noopener">{dl_bonus_lbl}</a>')

    visual_card = mo.Html(
        f"""
        <div style="border:1px solid #d5dde6; border-radius:10px; background:#ffffff; padding:12px; margin-top:4px;">
          <img src="{primary_media_src}" alt="{active_lesson['short']}" style="width:100%; height:auto; border-radius:6px; border:1px solid #e2e8f0; display:block;" />
          <div style="margin-top:8px; font-size:12.5px; color:#475569; display:flex; flex-wrap:wrap; gap:12px; align-items:center;">
            <strong style="color:#0f766e;">{share_lbl}</strong>
            {" · ".join(dl_links)}
          </div>
        </div>
        """
    )

    try_heading = "**नीचे लाइव लैब में अभी प्रयोग करें**" if is_hi else "**Try It Right Now in the Live Lab Below**"
    lesson_left = mo.vstack(
        [
            mo.md(f"## {active_lesson['title']}\n\n{active_lesson['story']}"),
            mo.callout(
                mo.md(f"{try_heading}\n\n{active_lesson['try_now']}"),
                kind="info",
            ),
            mo.callout(
                mo.md(active_lesson["verified"]),
                kind="success",
            ),
        ],
        gap=0.6,
    )

    hidden_msg = (
        "*इंटरैक्टिव ट्यूटोरियल छिपा है — दोबारा खोलने के लिए ऊपर ट्यूटोरियल स्विच चालू करें।*"
        if is_hi
        else "*Interactive Step-by-Step Tutorial hidden — toggle **Show Guided Tutorial & Visuals** above to reopen anytime.*"
    )
    tutorial_section = (
        mo.vstack(
            [
                mo.hstack([lesson_left, visual_card], widths=[1.15, 1.0], gap=1.2, wrap=True),
                quiz_radio,
            ],
            gap=0.75,
        )
        if show_tutorial_toggle.value
        else mo.md(hidden_msg)
    )
    tutorial_section
    return active_lesson, quiz_radio, tutorial_section


@app.cell(hide_code=True)
def _(active_lesson, is_hi, mo, quiz_radio, show_tutorial_toggle):
    if not show_tutorial_toggle.value or quiz_radio.value is None:
        quiz_feedback = mo.md("")
    elif quiz_radio.value == active_lesson["quiz_answer"]:
        explain = active_lesson["quiz_explain"]
        quiz_feedback = mo.callout(
            mo.md(f"**✓** {explain}"),
            kind="success",
        )
    else:
        retry_msg = (
            f"**अच्छा प्रयास — एक बार फिर देखें!** ऊपर दिए गए भौतिक सिद्धांत को पढ़ें या नीचे स्लाइडर चलाकर देखें। *(संकेत: {active_lesson['quiz_explain']})*"
            if is_hi
            else f"**Not quite — good guess!** Re-check the physical mechanism above, or try the live controls below. *(Hint: {active_lesson['quiz_explain']})*"
        )
        quiz_feedback = mo.callout(
            mo.md(retry_msg),
            kind="warn",
        )
    quiz_feedback
    return (quiz_feedback,)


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
def _(SCENARIO_SPECS, active_lesson, init_lesson_id, initial_qp, is_hi, mo):
    scenario_options = {spec["label"]: key for key, spec in SCENARIO_SPECS.items()}
    if active_lesson["id"] == init_lesson_id and initial_qp.get("scenario") in SCENARIO_SPECS:
        init_scen_key = initial_qp["scenario"]
    else:
        init_scen_key = active_lesson["scenario"]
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
        label="1. अध्ययन परिदृश्य (पाठ से जुड़ा)" if is_hi else "1. Study Scenario (Synced with Lesson)",
        full_width=True,
    )
    feature_mode = mo.ui.dropdown(
        options=mode_options,
        value=init_mode_label,
        label="2. फ़ीचर स्थान चुनें" if is_hi else "2. Feature Space to Embed",
        full_width=True,
    )
    reducer_picker = mo.ui.dropdown(
        options=["PCA (Linear, Instant)", "t-SNE (Nonlinear Local Clusters)"],
        value="PCA (Linear, Instant)",
        label="3. 2D प्रक्षेपण विधि" if is_hi else "3. 2D Projection Method",
        full_width=True,
    )
    icc_band_picker = mo.ui.dropdown(
        options=icc_filter_options,
        value=init_icc_filter_label,
        label="4. Site-ICC बैंड फ़िल्टर" if is_hi else "4. Site-ICC Band Filter",
        full_width=True,
    )
    tau_slider = mo.ui.slider(
        start=0.0,
        stop=1.45,
        step=0.05,
        value=1.0,
        label="Dual-Block प्लगइन भार (tau)" if is_hi else "Dual-Block Plugin Gain (tau)",
        full_width=True,
    )
    icc_slider = mo.ui.slider(
        start=0.35,
        stop=0.90,
        step=0.05,
        value=0.50,
        label="ChannelICCProjector सीमा" if is_hi else "ChannelICCProjector Threshold",
        full_width=True,
    )
    custom_upload = mo.ui.file(
        filetypes=[".json", ".csv"],
        label="वैकल्पिक फ़ाइल अपलोड (.json / .csv)" if is_hi else "Optional Upload (.json / .csv)",
    )

    lab_heading = (
        "---\n### इंटरैक्टिव एम्बेडिंग और भौतिकी लैब नियंत्रण"
        if is_hi
        else "---\n### Interactive Embedding & Physics Lab Controls"
    )
    controls_panel = mo.vstack(
        [
            mo.md(lab_heading),
            mo.hstack([scenario_picker, feature_mode], widths="equal", gap=1.2, wrap=True),
            mo.hstack([reducer_picker, icc_band_picker], widths="equal", gap=1.2, wrap=True),
            mo.hstack([tau_slider, icc_slider, custom_upload], widths=[1.0, 1.0, 1.0], gap=1.2, wrap=True),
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
    active_lesson,
    available_classes,
    available_regions,
    available_streams,
    ch_names_all,
    channel_alias,
    default_streams,
    init_lesson_id,
    initial_qp,
    is_hi,
    mo,
    scen_spec,
):
    stream_filter = mo.ui.multiselect(
        options=available_streams,
        value=default_streams,
        label="5. सक्रिय डेटा स्रोत" if is_hi else "5. Active Added-Number Streams",
        full_width=True,
    )
    region_filter = mo.ui.multiselect(
        options=available_regions,
        value=available_regions,
        label="6. क्षेत्र / स्टेशन" if is_hi else "6. Landscapes / Stations",
        full_width=True,
    )
    class_filter = mo.ui.multiselect(
        options=available_classes,
        value=available_classes,
        label="7. भूमि-श्रेणी / नमी वर्ग" if is_hi else "7. Land-Cover / Moisture Classes",
        full_width=True,
    )

    color_options = {
        "Ground-Truth Class / Moisture Regime": "label",
        "Focus Added Number Value (Continuous Heatmap)": "channel",
        "Landscape / USCRN Station": "region",
    }
    color_key_to_label = {v: k for k, v in color_options.items()}
    if active_lesson["id"] == init_lesson_id and initial_qp.get("color_by") in color_key_to_label:
        init_color_key = initial_qp["color_by"]
    else:
        init_color_key = active_lesson.get("default_color_by", "label")
    init_color_label = color_key_to_label.get(
        init_color_key,
        "Ground-Truth Class / Moisture Regime",
    )
    color_by_picker = mo.ui.dropdown(
        options=color_options,
        value=init_color_label,
        label="8. 2D मानचित्र रंग आधार" if is_hi else "8. Color 2D Map By",
        full_width=True,
    )

    qp_ch = initial_qp.get("channel", "") if active_lesson["id"] == init_lesson_id else ""
    init_focus_ch = qp_ch if qp_ch in ch_names_all else (
        scen_spec["default_channel"] if scen_spec["default_channel"] in ch_names_all else ch_names_all[0]
    )
    focus_channel_options = {channel_alias(c, is_hi=is_hi): c for c in ch_names_all}
    init_focus_label = channel_alias(init_focus_ch, is_hi=is_hi)
    focus_channel_picker = mo.ui.dropdown(
        options=focus_channel_options,
        value=init_focus_label,
        label="9. मुख्य भौतिक परत चुनें" if is_hi else "9. Focus Physical / Road Layer",
        full_width=True,
    )
    pct_range_slider = mo.ui.range_slider(
        start=0,
        stop=100,
        step=5,
        value=[0, 100],
        label="10. प्रतिशत सीमा चुनें (%)" if is_hi else "10. Focus Value Percentile Slice (%)",
        full_width=True,
    )

    scen_prefix = "**सक्रिय परिदृश्य:**" if is_hi else "**Active Scenario:**"
    filter_panel = mo.vstack(
        [
            mo.md(f"> {scen_prefix} {scen_spec['summary']}"),
            mo.hstack([stream_filter, region_filter], widths="equal", gap=1.2, wrap=True),
            mo.hstack([class_filter, color_by_picker], widths="equal", gap=1.2, wrap=True),
            mo.hstack([focus_channel_picker, pct_range_slider], widths="equal", gap=1.2, wrap=True),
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
    channel_alias,
    channel_desc,
    custom_note,
    flagged_idxs,
    focus_ch,
    icc_slider,
    is_hi,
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
    focus_display = channel_alias(focus_ch, is_hi=is_hi)

    summary_callout = mo.md(
        f"""
        {note_block}
        ### Live Spatially-Grouped Verification (`{len(s_raw)}` filtered points · `{len(ch_names)}` active layers · `{probe_icc['n_sites']}` sites/stations · `tau = {tau_slider.value:.2f}`)

        **Focus Layer:** **{focus_display}** — {channel_desc(focus_ch)} *(active value slice: `{v_lo:.3f}` to `{v_hi:.3f}`)*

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
def _(alt, channel_alias, color_by_picker, embed_df, feature_mode, focus_ch, is_hi, mo):
    cmode = color_by_picker.value
    focus_lbl = channel_alias(focus_ch, is_hi=is_hi, include_code=False)
    if cmode == "channel":
        color_enc = alt.Color(
            "focus_value:Q",
            title=focus_lbl,
            scale=alt.Scale(scheme="viridis"),
            legend=alt.Legend(orient="bottom", gradientLength=260),
        )
        title_str = f"2D Embedding Cloud ({feature_mode.value}) Colored by {focus_lbl} — Drag to Select"
    elif cmode == "region":
        color_enc = alt.Color(
            "region:N",
            title="Landscape / Station",
            legend=alt.Legend(orient="bottom", columns=2, labelLimit=220),
        )
        title_str = f"2D Embedding Cloud ({feature_mode.value}) Colored by Site / Region — Drag to Select"
    else:
        color_enc = alt.Color(
            "label:N",
            title="Ground-Truth Class / Moisture",
            legend=alt.Legend(orient="bottom", columns=3, labelLimit=180),
        )
        title_str = f"2D Embedding Cloud ({feature_mode.value}) — Drag to Select Cluster"

    scatter = (
        alt.Chart(embed_df)
        .mark_circle(size=64, opacity=0.86)
        .encode(
            x=alt.X("dim_1:Q", title="Embedding Dimension 1"),
            y=alt.Y("dim_2:Q", title="Embedding Dimension 2"),
            color=color_enc,
            tooltip=["pixel_id:N", "region:N", "label:N", "focus_channel:N", "focus_value:Q", "tessera_l2_norm:Q", "dim_1:Q", "dim_2:Q"],
        )
        .properties(width=620, height=400, title=title_str)
        .configure(font="Noto Sans Devanagari, PT Sans, sans-serif")
    )
    embed_chart = mo.ui.altair_chart(scatter)
    embed_chart
    return embed_chart, scatter


@app.cell(hide_code=True)
def _(alt, ch_names, channel_alias, channel_desc, channel_stream, flagged_idxs, icc_slider, icc_vals, is_hi, mo, np, pd, probe_icc, s_raw):
    icc_df = pd.DataFrame(
        {
            "layer_name": [channel_alias(c, is_hi=is_hi, include_code=False) for c in ch_names],
            "code": ch_names,
            "stream": [channel_stream(c) for c in ch_names],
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
            x=alt.X("site_icc:Q", title="Label-Blind Site ICC (Between-Site Share)", scale=alt.Scale(domain=[0, 1])),
            y=alt.Y("layer_name:N", sort="-x", title="Active Physical / Road Layer", axis=alt.Axis(labelLimit=210)),
            color=alt.Color(
                "status:N",
                scale=alt.Scale(
                    domain=["Direct Physical", "Centred (ICC >= thr)"],
                    range=["#0f766e", "#d97706"],
                ),
            ),
            tooltip=["layer_name:N", "code:N", "stream:N", "meaning:N", "site_icc:Q", "status:N", "probe_weight:Q"],
        )
        .properties(width=360, height=max(240, len(ch_names) * 18), title=f"Site-ICC Audit of Active Layers (Threshold = {icc_slider.value:.2f})")
    )
    rule = alt.Chart(pd.DataFrame({"thr": [icc_slider.value]})).mark_rule(color="#b91c1c", strokeDash=[5, 4], strokeWidth=2).encode(x="thr:Q")

    weight_bar = (
        alt.Chart(icc_df.sort_values("probe_weight", ascending=False).head(12))
        .mark_bar(color="#1d4ed8")
        .encode(
            x=alt.X("probe_weight:Q", title="Mean |Linear Readout Weight|"),
            y=alt.Y("layer_name:N", sort="-x", title="Most Influential Active Layers", axis=alt.Axis(labelLimit=210)),
            tooltip=["layer_name:N", "code:N", "probe_weight:Q", "site_icc:Q", "meaning:N"],
        )
        .properties(width=360, height=290, title="Which Active Layers Helped TESSERA Most?")
    )

    icc_chart = (icc_bar + rule).configure(font="Noto Sans Devanagari, PT Sans, sans-serif")
    weight_chart = weight_bar.configure(font="Noto Sans Devanagari, PT Sans, sans-serif")

    channel_catalog_table = mo.ui.table(icc_df.sort_values("probe_weight", ascending=False), selection=None)
    diagnostics_section = mo.vstack(
        [
            mo.hstack([icc_chart, weight_chart], gap=1.2, wrap=True),
            mo.md("### Dictionary & Live Weights of Currently Filtered Layers"),
            channel_catalog_table,
        ],
        gap=0.75,
    )
    diagnostics_section
    return channel_catalog_table, diagnostics_section, icc_bar, icc_df, rule, weight_bar


@app.cell(hide_code=True)
def _(ch_names, channel_alias, embed_chart, embed_df, focus_ch, mo, np, plt):
    sel_df = embed_chart.value if len(embed_chart.value) > 0 else embed_df.head(12)
    sel_label = (
        f"Inspecting {len(sel_df)} brush-selected points"
        if len(embed_chart.value) > 0
        else "No box selected yet — showing first 12 filtered points (drag on the scatter plot above to drill down)"
    )

    sel_idx = sel_df["index"].to_numpy(dtype=int)
    show_chs = ch_names[: min(12, len(ch_names))]
    show_labels = [channel_alias(c, is_hi=False, include_code=False) for c in show_chs]
    all_means = np.array([embed_df[c].mean() for c in show_chs])
    all_stds = np.array([max(float(embed_df[c].std()), 1e-6) for c in show_chs])
    sel_z = np.array([(embed_df.iloc[sel_idx][c].mean() - all_means[i]) / all_stds[i] for i, c in enumerate(show_chs)])

    fig, ax = plt.subplots(figsize=(9.2, max(2.6, 0.30 * len(show_chs) + 0.8)))
    colors = ["#0f766e" if v >= 0 else "#b91c1c" for v in sel_z]
    ax.barh(show_labels[::-1], sel_z[::-1], color=colors[::-1])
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
def _(MEDIA_ASSETS, mo, resolve_media_url):
    card_blocks: list[str] = []
    for asset in MEDIA_ASSETS:
        preview_file = asset["gif"] or asset["png"]
        preview_url = resolve_media_url(preview_file)
        png_url = resolve_media_url(asset["png"])
        gif_link = (
            f'<a href="{resolve_media_url(asset["gif"])}" download="{asset["gif"]}" target="_blank" rel="noopener" style="color:#0f766e; font-weight:600;">Download GIF</a> · '
            if asset["gif"]
            else ""
        )
        card_blocks.append(
            f"""
            <div style="border:1px solid #d5dde6; border-radius:10px; background:#ffffff; overflow:hidden; display:flex; flex-direction:column;">
              <img src="{preview_url}" alt="{asset['title']}" loading="lazy" style="width:100%; height:auto; border-bottom:1px solid #e2e8f0; display:block;" />
              <div style="padding:10px 12px; font-size:12.5px; line-height:1.45;">
                <div style="font-weight:700; color:#14181f; margin-bottom:4px;">{asset['title']}</div>
                <div style="color:#475569; margin-bottom:8px;">{asset['caption']}</div>
                <div>{gif_link}<a href="{png_url}" download="{asset['png']}" target="_blank" rel="noopener" style="color:#1d4ed8; font-weight:600;">Download 300-DPI PNG</a></div>
              </div>
            </div>
            """
        )

    gallery_html = mo.Html(
        f"""
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap:14px; margin-top:8px;">
          {''.join(card_blocks)}
        </div>
        """
    )

    media_kit_section = mo.accordion(
        {
            "Visual & Animation Kit for Social Media, News Articles & Classrooms (6 Looping GIFs + 7 Print-Ready 300-DPI PNGs, AGPL-3.0)": mo.vstack(
                [
                    mo.md(
                        "Every visual and animation below is generated directly from our verified 120-site, 36-primary-test data (`AGPL-3.0-or-later`). Right-click or click the download links for LinkedIn, X, Instagram, journalism features, and lectures."
                    ),
                    gallery_html,
                ]
            )
        }
    )
    media_kit_section
    return (media_kit_section,)


@app.cell(hide_code=True)
def _(
    SCENARIO_SPECS,
    TUTORIAL_LESSONS,
    TUTORIAL_LESSONS_HI,
    compute_channel_icc_and_project,
    evaluate_dual_block_probe,
    filter_channel_indices,
    np,
):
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

        assert len(TUTORIAL_LESSONS) == 6
        assert len(TUTORIAL_LESSONS_HI) == 6
        for lesson in TUTORIAL_LESSONS:
            assert lesson["scenario"] in SCENARIO_SPECS
            assert lesson["quiz_answer"] in lesson["quiz_options"]
            hi_lesson = TUTORIAL_LESSONS_HI[lesson["id"]]
            assert hi_lesson["quiz_answer"] in hi_lesson["quiz_options"]

    return (test_channel_icc_projector_and_dual_block_probe,)


if __name__ == "__main__":
    app.run()
