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
            "title": "400x Finer Pixel Sharpness & Lower 5 cm Soil-Moisture Error (10 m vs 200 m)",
            "caption": "Inside one 200 m official L3_SME2 pixel (4 hectares), 10 m TESSERA + GeoPlugin resolves 400 individual farm-sized cells while lowering pooled 5 cm soil-moisture RMSE from 0.1175 to 0.0870 m3/m3 on identical quality-checked passes (n = 70 across 12 USCRN stations).",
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
            "caption": "Across 108 Indian landscapes and 12 USCRN stations (36 locked tests, 0.0-diff CPU replay), GeoPlugin recorded 10/26 multi-sensor Holm wins + 1/4 H2 win and 0 losses, while publishing every null and simpler baseline openly.",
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
                "**`0.0893 m^3/m^3`** (`11/12`, Holm `p = 0.00293`; **`0.0941`** without modeled `GWETTOP`; past-only "
                "meteorology alone scored `0.1012`). On identical quality-checked `bit-0` frames (`n = 70`), `10 m` "
                "multi-plugin reached **`0.0870`** vs `0.1175 m^3/m^3` for official `200 m` `L3_SME2` at `400x` finer pixel density."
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
                "preprint (`10.31223/X5FV7Q`) are open under `AGPL-3.0-or-later` / `CC BY 4.0`."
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

    SCENARIO_TO_DEFAULT_LESSON: dict[str, str] = {
        "monsoon_0s2": "1",
        "worldcover_2bs": "2",
        "thermal_icc": "3",
        "uscrn_soil": "4",
        "canopy_terrain": "5",
        "jrc_water": "5",
        "uscrn_no_gwettop": "6",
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
        MEDIA_ASSETS,
        SCENARIO_SPECS,
        SCENARIO_TO_DEFAULT_LESSON,
        TUTORIAL_LESSONS,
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
def _(SCENARIO_TO_DEFAULT_LESSON, TUTORIAL_LESSONS, mo):
    def get_initial_query_params() -> dict[str, str]:
        if mo.app_meta().mode == "script":
            return {}
        try:
            qp = mo.query_params()
            out: dict[str, str] = {}
            for k in ("lesson", "scenario", "mode", "icc_filter", "color_by", "channel"):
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
    valid_lesson_ids = {item["id"] for item in TUTORIAL_LESSONS}
    qp_lesson = initial_qp.get("lesson", "")
    if qp_lesson in valid_lesson_ids:
        init_lesson_id = qp_lesson
    else:
        init_lesson_id = SCENARIO_TO_DEFAULT_LESSON.get(
            initial_qp.get("scenario", "monsoon_0s2"),
            "1",
        )

    lesson_options = {item["title"]: item["id"] for item in TUTORIAL_LESSONS}
    lesson_id_to_title = {item["id"]: item["title"] for item in TUTORIAL_LESSONS}

    lesson_picker = mo.ui.dropdown(
        options=lesson_options,
        value=lesson_id_to_title[init_lesson_id],
        label="Interactive Step-by-Step Tutorial — Choose a Lesson",
        full_width=True,
    )
    show_tutorial_toggle = mo.ui.switch(
        value=True,
        label="Show Guided Tutorial & Visuals",
    )

    intro_header = mo.vstack(
        [
            mo.md(
                """
                # GeoPlugin & NISAR-TESSERA: Interactive Step-by-Step Tutorial & Live Embedding Lab

                **Everything runs automatically on your own browser's WebAssembly CPU** — zero server uploads, zero GPU needed. Follow the **6-step interactive tutorial** below to build real physical intuition from first principles, test your understanding with live experiments on our verified 120-site data, or press **`Ctrl+.` / `⌘+.`** anytime to reveal and edit every Python cell live.
                """
            ),
            mo.hstack([lesson_picker, show_tutorial_toggle], widths=[3.4, 1.0], align="end", gap=1.0),
        ],
        gap=0.5,
    )
    intro_header
    return (
        get_initial_query_params,
        init_lesson_id,
        initial_qp,
        intro_header,
        lesson_picker,
        resolve_media_url,
        show_tutorial_toggle,
    )


@app.cell(hide_code=True)
def _(TUTORIAL_LESSONS, lesson_picker, mo, resolve_media_url, show_tutorial_toggle):
    active_lesson = next(
        (item for item in TUTORIAL_LESSONS if item["id"] == lesson_picker.value),
        TUTORIAL_LESSONS[0],
    )

    quiz_radio = mo.ui.radio(
        options=active_lesson["quiz_options"],
        label=active_lesson["quiz_question"],
    )

    primary_media_file = active_lesson["gif"] or active_lesson["png"]
    primary_media_src = resolve_media_url(primary_media_file)
    png_src = resolve_media_url(active_lesson["png"])
    gif_src = resolve_media_url(active_lesson["gif"]) if active_lesson["gif"] else ""

    dl_links: list[str] = []
    if gif_src:
        dl_links.append(f'<a href="{gif_src}" download="{active_lesson["gif"]}" target="_blank" rel="noopener">Download Animated GIF</a>')
    if png_src:
        dl_links.append(f'<a href="{png_src}" download="{active_lesson["png"]}" target="_blank" rel="noopener">Download 300-DPI PNG</a>')
    if active_lesson.get("secondary_gif"):
        sec_gif_src = resolve_media_url(active_lesson["secondary_gif"])
        dl_links.append(f'<a href="{sec_gif_src}" download="{active_lesson["secondary_gif"]}" target="_blank" rel="noopener">Bonus Animation GIF</a>')

    visual_card = mo.Html(
        f"""
        <div style="border:1px solid #d5dde6; border-radius:10px; background:#ffffff; padding:12px; margin-top:4px;">
          <img src="{primary_media_src}" alt="{active_lesson['short']}" style="width:100%; height:auto; border-radius:6px; border:1px solid #e2e8f0; display:block;" />
          <div style="margin-top:8px; font-size:12.5px; color:#475569; display:flex; flex-wrap:wrap; gap:12px; align-items:center;">
            <strong style="color:#0f766e;">Shareable Visual (AGPL-3.0):</strong>
            {" · ".join(dl_links)}
          </div>
        </div>
        """
    )

    lesson_left = mo.vstack(
        [
            mo.md(f"## {active_lesson['title']}\n\n{active_lesson['story']}"),
            mo.callout(
                mo.md(f"**Try It Right Now in the Live Lab Below**\n\n{active_lesson['try_now']}"),
                kind="info",
            ),
            mo.callout(
                mo.md(active_lesson["verified"]),
                kind="success",
            ),
        ],
        gap=0.6,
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
        else mo.md("*Interactive Step-by-Step Tutorial hidden — toggle **Show Guided Tutorial & Visuals** above to reopen anytime.*")
    )
    tutorial_section
    return active_lesson, quiz_radio, tutorial_section


@app.cell(hide_code=True)
def _(active_lesson, mo, quiz_radio, show_tutorial_toggle):
    if not show_tutorial_toggle.value or quiz_radio.value is None:
        quiz_feedback = mo.md("")
    elif quiz_radio.value == active_lesson["quiz_answer"]:
        quiz_feedback = mo.callout(
            mo.md(f"**Correct!** {active_lesson['quiz_explain']}"),
            kind="success",
        )
    else:
        quiz_feedback = mo.callout(
            mo.md(
                f"**Not quite — good guess!** Re-check the physical mechanism above, or try the live controls below. "
                f"*(Hint: {active_lesson['quiz_explain']})*"
            ),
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
def _(SCENARIO_SPECS, active_lesson, init_lesson_id, initial_qp, mo):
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
        label="1. Study Scenario (Synced with Lesson)",
        full_width=True,
    )
    feature_mode = mo.ui.dropdown(
        options=mode_options,
        value=init_mode_label,
        label="2. Feature Space to Embed",
        full_width=True,
    )
    reducer_picker = mo.ui.dropdown(
        options=["PCA (Linear, Instant)", "t-SNE (Nonlinear Local Clusters)"],
        value="PCA (Linear, Instant)",
        label="3. 2D Projection Method",
        full_width=True,
    )
    icc_band_picker = mo.ui.dropdown(
        options=icc_filter_options,
        value=init_icc_filter_label,
        label="4. Site-ICC Band Filter",
        full_width=True,
    )
    tau_slider = mo.ui.slider(
        start=0.0,
        stop=1.45,
        step=0.05,
        value=1.0,
        label="Dual-Block Plugin Gain (tau)",
        full_width=True,
    )
    icc_slider = mo.ui.slider(
        start=0.35,
        stop=0.90,
        step=0.05,
        value=0.50,
        label="ChannelICCProjector Threshold",
        full_width=True,
    )
    custom_upload = mo.ui.file(
        filetypes=[".json", ".csv"],
        label="Optional Upload (.json / .csv)",
    )

    controls_panel = mo.vstack(
        [
            mo.md("---\n### Interactive Embedding & Physics Lab Controls"),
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
    default_streams,
    init_lesson_id,
    initial_qp,
    mo,
    scen_spec,
):
    stream_filter = mo.ui.multiselect(
        options=available_streams,
        value=default_streams,
        label="5. Active Added-Number Streams",
        full_width=True,
    )
    region_filter = mo.ui.multiselect(
        options=available_regions,
        value=available_regions,
        label="6. Landscapes / Stations",
        full_width=True,
    )
    class_filter = mo.ui.multiselect(
        options=available_classes,
        value=available_classes,
        label="7. Land-Cover / Moisture Classes",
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
        label="8. Color 2D Map By",
        full_width=True,
    )

    qp_ch = initial_qp.get("channel", "") if active_lesson["id"] == init_lesson_id else ""
    init_focus_ch = qp_ch if qp_ch in ch_names_all else (
        scen_spec["default_channel"] if scen_spec["default_channel"] in ch_names_all else ch_names_all[0]
    )
    focus_channel_picker = mo.ui.dropdown(
        options=ch_names_all,
        value=init_focus_ch,
        label="9. Focus Added Number",
        full_width=True,
    )
    pct_range_slider = mo.ui.range_slider(
        start=0,
        stop=100,
        step=5,
        value=[0, 100],
        label="10. Focus Value Percentile Slice (%)",
        full_width=True,
    )

    filter_panel = mo.vstack(
        [
            mo.md(f"> **Active Scenario:** {scen_spec['summary']}"),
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
            legend=alt.Legend(orient="bottom", gradientLength=280),
        )
        title_str = f"2D Embedding Cloud ({feature_mode.value}) Colored by `{focus_ch}` — Drag to Select Cluster"
    elif cmode == "region":
        color_enc = alt.Color(
            "region:N",
            title="Landscape / Station",
            legend=alt.Legend(orient="bottom", columns=3, labelLimit=240),
        )
        title_str = f"2D Embedding Cloud ({feature_mode.value}) Colored by Site / Region — Drag to Select Cluster"
    else:
        color_enc = alt.Color(
            "label:N",
            title="Ground-Truth Class / Moisture",
            legend=alt.Legend(orient="bottom", columns=4, labelLimit=180),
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
        .properties(width=680, height=420, title=title_str)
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
        .properties(width=410, height=max(240, len(ch_names) * 16), title=f"Site-ICC Audit of Active Channels (Threshold = {icc_slider.value:.2f})")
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
        .properties(width=410, height=280, title="Which Active Added Numbers Helped TESSERA Most?")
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
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(340px, 1fr)); gap:14px; margin-top:8px;">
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
        for lesson in TUTORIAL_LESSONS:
            assert lesson["scenario"] in SCENARIO_SPECS
            assert lesson["quiz_answer"] in lesson["quiz_options"]

    return (test_channel_icc_projector_and_dual_block_probe,)


if __name__ == "__main__":
    app.run()
