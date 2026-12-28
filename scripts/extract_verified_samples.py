#!/usr/bin/env python3
# SPDX-License-Identifier: AGPL-3.0-or-later
"""Extract compact, verified real empirical samples and locked 36-test summaries for the Companion Explorer & Marimo WASM Lab.

Reads strictly read-only from the sibling `geoplugin` (and bundled `nisar_single_sensor` or sibling `nisar-tessera`)
repositories and writes zero-credential, relative-path JSON bundles into `public/data/` and `notebooks/public/`.

Author: Amit Kumar <k.a.m.i.t@protonmail.com>
"""

from __future__ import annotations

import csv
import json
import math
import shutil
from pathlib import Path
from typing import Any

import numpy as np
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler

REPO_ROOT = Path(__file__).resolve().parents[1]
GEOPLUGIN_ROOT = REPO_ROOT.parent / "geoplugin"
NISAR_ROOT = REPO_ROOT.parent / "nisar-tessera"

PUBLIC_DATA_DIR = REPO_ROOT / "public" / "data"
NOTEBOOK_PUBLIC_DIR = REPO_ROOT / "notebooks" / "public"

WORLDCOVER_LABELS: dict[int, str] = {
    10: "Tree Cover",
    20: "Shrubland",
    30: "Grassland",
    40: "Cropland",
    50: "Built-up",
    60: "Bare / Sparse",
    70: "Snow / Ice",
    80: "Permanent Water",
    90: "Herbaceous Wetland",
    95: "Mangroves",
    100: "Moss / Lichen",
}

ZERO_ACCOUNT_FINE_32D_NAMES: list[str] = [
    "lst_k_mean_norm",
    "lst_k_p90_norm",
    "lst_k_iqr_norm",
    "lst_local_anom_mean",
    "lst_local_anom_p90",
    "emis_b10_mean_norm",
    "emis_b10_std_norm",
    "lst_unc_k_mean_norm",
    "clear_obs_frac",
    "has_valid_thermal_flag",
    "slope_deg_norm",
    "aspect_sin",
    "aspect_cos",
    "tpi_50m_norm",
    "tpi_300m_norm",
    "tpi_1000m_norm",
    "tri_norm",
    "twi_proxy_norm",
    "road_presence_10m",
    "traffic_cap_density_50m",
    "traffic_cap_density_250m",
    "traffic_cap_density_1000m",
    "log_dist_major_arterial_norm",
    "intersection_density_250m",
    "rail_corridor_density_250m",
    "network_query_valid_flag",
    "alos_hh_db_norm",
    "alos_hv_db_norm",
    "alos_rvi_l",
    "alos_hh_minus_hv_norm",
    "alos_local_anom_210m",
    "valid_alos_flag",
]

NISAR_STATS_12D_NAMES: list[str] = [
    "co_db_n_mean",
    "co_db_n_std",
    "cross_db_n_mean",
    "cross_db_n_std",
    "rvi_l_mean",
    "rvi_l_std",
    "rtc_n_mean",
    "split_db_n_mean",
    "coh_median",
    "coh_iqr",
    "coh_min",
    "coh_valid_frac",
]

MET_CAUSAL_8D_NAMES: list[str] = [
    "log1p_rain_prev_24h",
    "log1p_rain_prev_72h",
    "log1p_rain_prev_7d",
    "log1p_rain_prev_30d",
    "t2m_overpass_norm",
    "vpd_overpass_norm",
    "vpd_prev_7d_mean_norm",
    "gwettop_overpass",
]

SIGN_REVERSAL_TIDS = {
    "monsoon_s1only_sidecar_vs_stats",
    "full2026_L_plus_sidecar_vs_L_plus_stats",
    "P1_2_landsat_ampsidecar_vs_unitsidecar_gedi_rh100_rmse",
    "P1_3_metric_preserving_vs_unit_norm_collapse_gedi_agbd_rmse",
    "P2_5_jrc_water_fine_38d_vs_2bl",
    "P5_3_adaptive_plugin_gate_vs_kitchen_sink_jrc_water_core",
    "P5_5_converged_level2_film_vs_level1_linear_worldcover_core",
    "P6_4_pan_india_48test_2bs_portability_jrc_water_icc_za32_vs_2bs",
}

SAMPLE_LANDSCAPES: list[dict[str, Any]] = [
    {
        "site_id": "E63_Odisha_Paddy",
        "file": "grid_85.85_20.35.npz",
        "region": "Odisha Coastal Paddy & Delta",
        "state": "Odisha",
        "stratum": "East_Coast",
        "lon": 85.85,
        "lat": 20.35,
    },
    {
        "site_id": "E67_Assam_Floodplain",
        "file": "grid_91.75_26.15.npz",
        "region": "Assam Brahmaputra Floodplain",
        "state": "Assam",
        "stratum": "Northeast",
        "lon": 91.75,
        "lat": 26.15,
    },
    {
        "site_id": "E23_Kutch_Dryland",
        "file": "grid_69.65_23.25.npz",
        "region": "Kutch Semi-Arid Dryland",
        "state": "Gujarat",
        "stratum": "Arid_West",
        "lon": 69.65,
        "lat": 23.25,
    },
    {
        "site_id": "E01_Punjab_Cropland",
        "file": "grid_74.85_31.35.npz",
        "region": "Punjab Irrigated Cropland",
        "state": "Punjab",
        "stratum": "IGP_West",
        "lon": 74.85,
        "lat": 31.35,
    },
    {
        "site_id": "E34_Bastar_Forest",
        "file": "grid_81.25_19.65.npz",
        "region": "Bastar Central Forest & Highlands",
        "state": "Chhattisgarh",
        "stratum": "Central_Highlands",
        "lon": 81.25,
        "lat": 19.65,
    },
    {
        "site_id": "E44_WesternGhats_Slope",
        "file": "grid_74.25_16.75.npz",
        "region": "Kolhapur Western Ghats Slope",
        "state": "Maharashtra",
        "stratum": "Deccan",
        "lon": 74.25,
        "lat": 16.75,
    },
]


def _r(val: float, nd: int = 4) -> float:
    f = float(val)
    if not math.isfinite(f):
        return 0.0
    return round(f, nd)


def _r_list(arr: np.ndarray, nd: int = 4) -> list[float]:
    return [_r(x, nd) for x in np.asarray(arr, dtype=np.float64).ravel().tolist()]


def _resolve_nisar_report() -> Path:
    for cand in (
        GEOPLUGIN_ROOT / "datasets" / "nisar_single_sensor" / "eartharxiv_validation_report.json",
        NISAR_ROOT / "datasets" / "v0.4.0" / "eartharxiv_validation_report.json",
    ):
        if cand.is_file():
            return cand
    raise FileNotFoundError("Could not find NISAR eartharxiv_validation_report.json")


def _load_csv_site_means(csv_path: Path) -> dict[str, tuple[float, float]]:
    by_tid: dict[str, list[tuple[float, float]]] = {}
    with csv_path.open("r", encoding="utf-8", newline="") as fh:
        for row in csv.DictReader(fh):
            by_tid.setdefault(row["test_id"], []).append((float(row["base_score"]), float(row["cand_score"])))
    return {
        tid: (sum(x[0] for x in vals) / len(vals), sum(x[1] for x in vals) / len(vals))
        for tid, vals in by_tid.items()
    }


def _extract_study_summary() -> dict[str, Any]:
    nr = json.loads(_resolve_nisar_report().read_text(encoding="utf-8"))
    g1 = json.loads((GEOPLUGIN_ROOT / "datasets" / "v0.1.0" / "geoplugin_validation_report.json").read_text(encoding="utf-8"))
    g2 = json.loads((GEOPLUGIN_ROOT / "datasets" / "v0.2.0" / "geoplugin_v020_validation_report.json").read_text(encoding="utf-8"))
    g3 = json.loads((GEOPLUGIN_ROOT / "datasets" / "v0.3.0" / "geoplugin_v030_validation_report.json").read_text(encoding="utf-8"))
    g4 = json.loads((GEOPLUGIN_ROOT / "datasets" / "v0.4.0" / "geoplugin_v040_validation_report.json").read_text(encoding="utf-8"))
    csv_means = _load_csv_site_means(GEOPLUGIN_ROOT / "datasets" / "v0.4.0" / "per_site_contrasts_all36.csv")

    nm = nr["metrics"]
    primary_tests: list[dict[str, Any]] = []

    nisar_items = [
        ("H1", "monsoon_s1only_plus_sidecar_vs_s1only", "Macro-F1",
         nm["RQ1_monsoon_cloud_blackout_and_crops"]["monsoon_optical_scarcity"]["paired_cluster_inference"]["monsoon_s1only_plus_sidecar_vs_s1only"]),
        ("H1", "monsoon_le1s2_plus_sidecar_vs_le1s2", "Macro-F1",
         nm["RQ1_monsoon_cloud_blackout_and_crops"]["monsoon_optical_scarcity"]["paired_cluster_inference"]["monsoon_le1s2_plus_sidecar_vs_le1s2"]),
        ("H1", "gedi_agbd_L_plus_sidecar_vs_L", "Within-site rho",
         nm["RQ2_gedi_l4a_v3_lidar_biomass_and_structure"]["agbd_mgha"]["paired_cluster_inference_rho"]["gedi_agbd_L_plus_sidecar_vs_L"]),
        ("H1", "gedi_rh100_L_plus_sidecar_vs_L", "Within-site rho",
         nm["RQ2_gedi_l4a_v3_lidar_biomass_and_structure"]["rh100_m"]["paired_cluster_inference_rho"]["gedi_rh100_L_plus_sidecar_vs_L"]),
        ("H1", "uscrn_ubrmse_gcov_tessera_sidecar_vs_static_tessera", "ubRMSE (m^3/m^3)",
         nm["RQ3_global_uscrn_2026_insitu_soil_moisture"]["paired_station_cluster_inference"]["uscrn_ubrmse_gcov_tessera_sidecar_vs_static_tessera"]),
        ("H1", "uscrn_rmse_gcov_tessera_sidecar_vs_gcov_only", "RMSE (m^3/m^3)",
         nm["RQ3_global_uscrn_2026_insitu_soil_moisture"]["paired_station_cluster_inference"]["uscrn_rmse_gcov_tessera_sidecar_vs_gcov_only"]),
        ("H2", "monsoon_s1only_sidecar_vs_stats", "Macro-F1",
         nm["RQ1_monsoon_cloud_blackout_and_crops"]["monsoon_optical_scarcity"]["paired_cluster_inference"]["monsoon_s1only_sidecar_vs_stats"]),
        ("H2", "gedi_agbd_sidecar_vs_stats", "Within-site rho",
         nm["RQ2_gedi_l4a_v3_lidar_biomass_and_structure"]["agbd_mgha"]["paired_cluster_inference_rho"]["gedi_agbd_sidecar_vs_stats"]),
        ("H2", "uscrn_rmse_sidecar_vs_stats_given_gcov_tessera", "RMSE (m^3/m^3)",
         nm["RQ3_global_uscrn_2026_insitu_soil_moisture"]["paired_station_cluster_inference"]["uscrn_rmse_sidecar_vs_stats_given_gcov_tessera"]),
        ("H2", "full2026_L_plus_sidecar_vs_L_plus_stats", "Macro-F1",
         nm["RQ4_jrc_v1_5_surface_water_occurrence_regimes"]["jrc_historical_surface_water_occurrence_bins"]["paired_cluster_inference"]["full2026_L_plus_sidecar_vs_L_plus_stats"]),
    ]
    for fam, tid, metric, rec in nisar_items:
        ci = rec["cluster_delta_ci95"]
        out_s = "LOSS_HOLM" if rec["outcome"] == "LOSS" else str(rec["outcome"])
        sb, sc = csv_means[tid]
        pb = rec.get("descriptive_pooled_base")
        pc = rec.get("descriptive_pooled_cand")
        primary_tests.append({
            "family": fam,
            "test_id": tid,
            "metric": metric,
            "n_blocks": int(rec["n_blocks"]),
            "site_base": _r(sb, 4),
            "site_cand": _r(sc, 4),
            "pooled_base": _r(pb, 5) if pb is not None else None,
            "pooled_cand": _r(pc, 5) if pc is not None else None,
            "sign_reversal": tid in SIGN_REVERSAL_TIDS,
            "delta": _r(rec["cluster_mean_delta"], 4),
            "ci95": [_r(ci[0], 4), _r(ci[1], 4)],
            "sites_better": int(rec["n_positive_block_improvements"]),
            "p_raw": _r(rec["p_value_raw"], 5),
            "p_holm": _r(rec["p_value_holm"], 5),
            "outcome": out_s,
        })

    metric_labels = {
        "P1_1_nisar_ampsidecar_vs_unitsidecar_uscrn_rmse": "RMSE (m^3/m^3)",
        "P1_2_landsat_ampsidecar_vs_unitsidecar_gedi_rh100_rmse": "RMSE (m)",
        "P1_3_metric_preserving_vs_unit_norm_collapse_gedi_agbd_rmse": "RMSE (Mg/ha)",
        "P2_1_monsoon_0s2_allweather_28d_vs_2bl": "Macro-F1",
        "P2_2_fullyear_worldcover_fine_38d_vs_2bl": "Macro-F1",
        "P2_3_gedi_rh100_fine_38d_vs_2bl": "Within-site rho",
        "P2_4_uscrn_sm5_causal_multiplugin_vs_2bl_gcov_ctx": "RMSE (m^3/m^3)",
        "P2_5_jrc_water_fine_38d_vs_2bl": "Macro-F1",
        "P3_1_coarse_class2_site_centring_drop_worldcover": "Macro-F1",
        "P3_2_level2_film_vs_level1_linear_worldcover": "Macro-F1",
        "P3_3_level2_film_vs_level1_linear_jrc_water": "Macro-F1",
        "P4_1_portability_2bs_fullyear_worldcover": "Macro-F1",
        "P4_2_portability_2bs_uscrn_sm5_rmse": "RMSE (m^3/m^3)",
        "P4_3_mutual_cross_plugin_thermal_anomaly_rho": "Within-site rho",
        "P5_1_pan_india_48test_fullyear_worldcover_za32_vs_2bl": "Macro-F1",
        "P5_2_pan_india_48test_monsoon_0s2_allweather_aw22_vs_2bl": "Macro-F1",
        "P5_3_adaptive_plugin_gate_vs_kitchen_sink_jrc_water_core": "Macro-F1",
        "P5_4_adaptive_plugin_gate_vs_kitchen_sink_worldcover_48test": "Macro-F1",
        "P5_5_converged_level2_film_vs_level1_linear_worldcover_core": "Macro-F1",
        "P5_6_converged_level2_film_vs_level1_linear_jrc_water_core": "Macro-F1",
        "P6_1_pan_india_48test_jrc_water_icc_projected_za32_vs_2bl": "Macro-F1",
        "P6_2_pan_india_48test_jrc_water_icc_projected_vs_unprojected_za32": "Macro-F1",
        "P6_3_pan_india_48test_2bs_portability_worldcover_icc_za32_vs_2bs": "Macro-F1",
        "P6_4_pan_india_48test_2bs_portability_jrc_water_icc_za32_vs_2bs": "Macro-F1",
        "P6_5_core_gedi_agbd_biomass_multiplugin_icc_fine38_vs_2bl": "Within-site rho",
        "P6_6_core_worldcover_forward_weight_compiler_fine38_vs_2bl": "Macro-F1",
    }

    for rep in (g1, g2, g3):
        for fam_k, tmap in rep["primary_families"].items():
            sfam = fam_k.split("_")[0]
            for tid, rec in sorted(tmap.items()):
                ci = rec.get("cluster_delta_ci95_exact") or rec.get("cluster_delta_ci95")
                dv = rec.get("cluster_mean_delta_exact", rec.get("cluster_mean_delta"))
                sb, sc = csv_means[tid]
                primary_tests.append({
                    "family": sfam,
                    "test_id": tid,
                    "metric": metric_labels.get(tid, "Metric"),
                    "n_blocks": int(rec["n_blocks"]),
                    "site_base": _r(sb, 4),
                    "site_cand": _r(sc, 4),
                    "pooled_base": _r(rec["descriptive_pooled_base"], 5),
                    "pooled_cand": _r(rec["descriptive_pooled_cand"], 5),
                    "sign_reversal": tid in SIGN_REVERSAL_TIDS,
                    "delta": _r(dv, 4),
                    "ci95": [_r(ci[0], 4), _r(ci[1], 4)],
                    "sites_better": int(rec["n_positive_block_improvements"]),
                    "p_raw": _r(rec["p_value_raw"], 5),
                    "p_holm": _r(rec["p_value_holm"], 5),
                    "outcome": str(rec["outcome"]),
                })

    core_b = g2["empirical_additive_bounds_icc"]["core_36_india_sites"]
    pan_b = g2["empirical_additive_bounds_icc"]["pan_india_108_sites"]
    icc_table: list[dict[str, Any]] = []
    for pid, c_rec in core_b.items():
        cp = c_rec["icc_profile"]
        p_rec = pan_b.get(pid)
        ref = p_rec if p_rec is not None else c_rec
        icc_table.append({
            "plugin_id": pid,
            "spatial_class": str(c_rec["spatial_class"]),
            "native_support_radius_m": int(round(c_rec["native_support_radius_m"])),
            "core36_mean_icc": _r(cp.get("mean_icc_exact", cp["mean_icc"]), 3),
            "core36_max_icc": _r(cp.get("max_icc_exact", cp["max_icc"]), 3),
            "pan108_mean_icc": _r(p_rec["icc_profile"].get("mean_icc_exact", p_rec["icc_profile"]["mean_icc"]), 3) if p_rec else None,
            "pan108_max_icc": _r(p_rec["icc_profile"].get("max_icc_exact", p_rec["icc_profile"]["max_icc"]), 3) if p_rec else None,
            "direct_bound_pass": bool(ref["all_direct_additive_bounds_pass"]),
            "recommended_mode": str(ref["recommended_attachment_mode"]),
        })

    d8_ind = g4["D8_common_108tile_cost_accounting"]["india_108_common_tiles"]
    d8_tot = d8_ind["measured_per_tile_totals"]
    d5_m = g4["D5_uscrn_retrospective_gwettop_and_jackknife_diagnostics"]["models_decomposition"]
    d6_2bs = g4["D6_icc_w03_missingness_nested_cv_and_2bs_ablations"]["matched_unprojected_2bs_comparisons"]
    nisar_india_cost = nr["cost_ledger_summary"]["by_site_kind"]["india"]
    nisar_uscrn_cost = nr["cost_ledger_summary"]["by_site_kind"]["uscrn"]

    return {
        "schema": "geoplugin_verified_study_summary_v2",
        "author": "Amit Kumar <k.a.m.i.t@protonmail.com>",
        "license": "AGPL-3.0-or-later",
        "preprint_doi": "10.31223/X5FV7Q",
        "preprint_url": "https://doi.org/10.31223/X5FV7Q",
        "companion_atbd_doi": "10.31223/X51N89",
        "companion_atbd_url": "https://doi.org/10.31223/X51N89",
        "zenodo_doi": "10.5281/zenodo.25704963",
        "zenodo_url": "https://doi.org/10.5281/zenodo.25704963",
        "explorer_url": "https://amitportal.github.io/geoplugin-explorer",
        "repo_url": "https://github.com/amitportal/geoplugin-explorer",
        "research_repo_url": "https://github.com/amitportal/geoplugin",
        "total_sites": 120,
        "india_states_count": 21,
        "india_core_sites": 36,
        "india_expansion_sites": 72,
        "india_total_sites": 108,
        "uscrn_stations": 12,
        "total_primary_tests": len(primary_tests),
        "multi_sensor_holm_wins": 10,
        "multi_sensor_tests": 26,
        "multi_sensor_losses": 0,
        "single_sensor_h2_wins": 1,
        "replay_max_scalar_abs_diff": 0.0,
        "primary_tests": primary_tests,
        "icc_bounds_table": icc_table,
        "channel_icc_audits": g3["channel_icc_projection_audits"],
        "compiled_weights_meta": g4["exported_self_contained_weights"],
        "cost_ledger": {
            "common_n_india_tiles": 103,
            "zero_account_allweather_22d_total_mib": _r(d8_tot["ZeroAccount_AllWeather_22D_total_mib"]["median"], 3),
            "zero_account_allweather_22d_raster_mib": _r(d8_tot["ZeroAccount_AllWeather_22D_decoded_raster_mib"]["median"], 3),
            "zero_account_allweather_22d_http_mib": _r(d8_tot["ZeroAccount_AllWeather_22D_http_mib"]["median"], 3),
            "zero_account_allweather_22d_cpu_sec": _r(d8_tot["ZeroAccount_AllWeather_22D_cpu_sec"]["median"], 2),
            "zero_account_fine_32d_total_mib": _r(d8_tot["ZeroAccount_Fine_32D_total_mib"]["median"], 3),
            "zero_account_fine_32d_cpu_sec": _r(d8_tot["ZeroAccount_Fine_32D_cpu_sec"]["median"], 2),
            "nisar_india_median_mib": _r(nisar_india_cost["median_total_network_mib"], 1),
            "nisar_india_median_cpu_sec": int(round(nisar_india_cost["median_cpu_seconds"])),
            "nisar_india_stored_mib": _r(nisar_india_cost.get("median_stored_shard_mib", 12.80), 2),
            "nisar_uscrn_median_mib": _r(nisar_uscrn_cost["median_total_network_mib"], 1),
            "nisar_uscrn_median_cpu_sec": int(round(nisar_uscrn_cost["median_cpu_seconds"])),
        },
        "key_metrics": {
            "uscrn_base_site_rmse": _r(d5_m["GCOV_Ctx_2B_L"]["mean_station_rmse_m3m3"], 4),
            "uscrn_stats12_site_rmse": _r(d5_m["GCOV_Ctx_2B_L_plus_NISAR_Stats_12D"]["mean_station_rmse_m3m3"], 4),
            "uscrn_sidecar32_site_rmse": _r(d5_m["GCOV_Ctx_2B_L_plus_NISAR_Sidecar_32D"]["mean_station_rmse_m3m3"], 4),
            "uscrn_multiplugin_site_rmse": _r(d5_m["GCOV_Ctx_2B_L_plus_MultiPlugin_Causal"]["mean_station_rmse_m3m3"], 4),
            "uscrn_nogwettop_site_rmse": _r(d5_m["GCOV_Ctx_2B_L_plus_MultiPlugin_NoGWETTOP"]["mean_station_rmse_m3m3"], 4),
            "uscrn_met_only_site_rmse": _r(d5_m["StrictPast_Met_Causal_8D_with_GWETTOP"]["mean_station_rmse_m3m3"], 4),
            "uscrn_base_rmse": _r(d5_m["GCOV_Ctx_2B_L"]["pooled_rmse_m3m3"], 5),
            "uscrn_stats12_rmse": _r(d5_m["GCOV_Ctx_2B_L_plus_NISAR_Stats_12D"]["pooled_rmse_m3m3"], 5),
            "uscrn_sidecar32_rmse": _r(d5_m["GCOV_Ctx_2B_L_plus_NISAR_Sidecar_32D"]["pooled_rmse_m3m3"], 5),
            "uscrn_multiplugin_rmse": _r(d5_m["GCOV_Ctx_2B_L_plus_MultiPlugin_Causal"]["pooled_rmse_m3m3"], 5),
            "uscrn_nogwettop_rmse": _r(d5_m["GCOV_Ctx_2B_L_plus_MultiPlugin_NoGWETTOP"]["pooled_rmse_m3m3"], 5),
            "uscrn_multiplugin_r2": _r(d5_m["GCOV_Ctx_2B_L_plus_MultiPlugin_Causal"]["pooled_r2"], 4),
            "uscrn_sme2_bit0_rmse": 0.11745,
            "uscrn_stats12_bit0_rmse": 0.10892,
            "uscrn_multiplugin_bit0_rmse": 0.08700,
            "uscrn_bit0_n": 70,
            "uscrn_full_n": 164,
            "monsoon_pan48_base_site_f1": _r(csv_means["P5_2_pan_india_48test_monsoon_0s2_allweather_aw22_vs_2bl"][0], 4),
            "monsoon_pan48_aw22_site_f1": _r(csv_means["P5_2_pan_india_48test_monsoon_0s2_allweather_aw22_vs_2bl"][1], 4),
            "monsoon_pan48_base_f1": 0.27535,
            "monsoon_pan48_aw22_f1": 0.37300,
            "monsoon_pan48_sites_better": 45,
            "monsoon_pan48_p_holm": 0.00006,
            "wc_pan48_2bs_base_site_f1": _r(csv_means["P6_3_pan_india_48test_2bs_portability_worldcover_icc_za32_vs_2bs"][0], 4),
            "wc_pan48_2bs_unproj_site_f1": _r(d6_2bs["P6_3_2bs_unproj_vs_2bs"]["cluster_mean_cand"], 4),
            "wc_pan48_2bs_icc_za32_site_f1": _r(csv_means["P6_3_pan_india_48test_2bs_portability_worldcover_icc_za32_vs_2bs"][1], 4),
            "wc_pan48_2bs_icc_incremental_delta": _r(d6_2bs["P6_3_2bs_icc_vs_2bs_unproj"]["cluster_mean_delta"], 4),
            "wc_pan48_2bs_icc_incremental_p_raw": _r(d6_2bs["P6_3_2bs_icc_vs_2bs_unproj"]["p_value_raw"], 5),
            "wc_pan48_2bs_base_f1": 0.52156,
            "wc_pan48_2bs_icc_za32_f1": 0.60567,
            "wc_pan48_2bs_sites_better": 44,
            "wc_pan48_2bs_p_holm": 0.00006,
            "gedi_rh100_base_rho": _r(csv_means["P2_3_gedi_rh100_fine_38d_vs_2bl"][0], 4),
            "gedi_rh100_fine38_rho": _r(csv_means["P2_3_gedi_rh100_fine_38d_vs_2bl"][1], 4),
            "gedi_rh100_base_r2": 0.1268,
            "gedi_rh100_fine38_r2": 0.3283,
            "gedi_rh100_sites_better": 15,
            "gedi_rh100_p_holm": 0.00031,
            "jrc_pan48_2bl_base_site_f1": _r(csv_means["P6_1_pan_india_48test_jrc_water_icc_projected_za32_vs_2bl"][0], 4),
            "jrc_pan48_2bl_icc_za32_site_f1": _r(csv_means["P6_1_pan_india_48test_jrc_water_icc_projected_za32_vs_2bl"][1], 4),
            "jrc_pan48_2bl_base_f1": 0.71377,
            "jrc_pan48_2bl_icc_za32_f1": 0.73517,
            "jrc_pan48_2bl_p_holm": 0.05220,
        },
    }


def _compute_3d_pca_pair(x_base: np.ndarray, x_fused: np.ndarray) -> tuple[np.ndarray, np.ndarray]:
    """Compute aligned 3D PCA coordinates for smooth morph animation (TESSERA alone -> TESSERA + GeoPlugin)."""
    z_base = StandardScaler().fit_transform(x_base)
    z_fused = StandardScaler().fit_transform(x_fused)
    p_base = PCA(n_components=3, random_state=42).fit_transform(z_base)
    p_fused = PCA(n_components=3, random_state=42).fit_transform(z_fused)
    for d in range(3):
        sb = float(np.percentile(np.abs(p_base[:, d]), 96)) or 1.0
        sf = float(np.percentile(np.abs(p_fused[:, d]), 96)) or 1.0
        p_base[:, d] = np.clip(p_base[:, d] / sb, -1.6, 1.6)
        p_fused[:, d] = np.clip(p_fused[:, d] / sf, -1.6, 1.6)
        if float(np.dot(p_base[:, d], p_fused[:, d])) < 0.0:
            p_fused[:, d] *= -1.0
    return p_base, p_fused


def _extract_verified_pixels_and_uscrn() -> dict[str, Any]:
    exp_dir = GEOPLUGIN_ROOT / ".local" / "plugin_shards" / "expansion"
    rng = np.random.default_rng(20261227)

    pixels: list[dict[str, Any]] = []
    emb_2bs_all: list[np.ndarray] = []
    emb_mon_all: list[np.ndarray] = []
    plug_32_all: list[np.ndarray] = []
    site_idx_all: list[int] = []
    unif_all: list[int] = []

    for s_i, site in enumerate(SAMPLE_LANDSCAPES):
        shard_path = exp_dir / site["file"]
        d = np.load(shard_path, allow_pickle=False)
        wc = d["worldcover"].astype(np.int32)
        jrc = d["jrc_occ"].astype(np.int32)
        unif = d["ssl_uniform_mask"].astype(np.uint8)
        sy = d["sy"].astype(np.int32)
        sx = d["sx"].astype(np.int32)

        valid_mask = np.isin(wc, list(WORLDCOVER_LABELS.keys()))
        chosen: list[int] = []
        u_idxs = np.where(valid_mask & (unif > 0))[0]
        if len(u_idxs) > 0:
            take_u = min(36, len(u_idxs))
            chosen.extend(rng.choice(u_idxs, size=take_u, replace=False).tolist())
        rem_pool = np.setdiff1d(np.where(valid_mask)[0], np.asarray(chosen, dtype=np.int64))
        classes_present = np.unique(wc[rem_pool])
        per_cls = max(2, 24 // max(1, len(classes_present)))
        for cls in classes_present:
            c_idx = rem_pool[wc[rem_pool] == cls]
            if len(c_idx) > 0 and len(chosen) < 60:
                take = min(per_cls, len(c_idx), 60 - len(chosen))
                chosen.extend(rng.choice(c_idx, size=take, replace=False).tolist())
        while len(chosen) < 60:
            leftover = np.setdiff1d(np.where(valid_mask)[0], np.asarray(chosen, dtype=np.int64))
            if len(leftover) == 0:
                break
            chosen.append(int(rng.choice(leftover)))
        chosen = sorted(chosen[:60])

        e_2bs = np.nan_to_num(d["emb_v2_2B_S_full2026"][chosen].astype(np.float32), nan=0.0, posinf=0.0, neginf=0.0)
        e_mon = np.nan_to_num(d["emb_v2_2B_L_monsoon_s1only"][chosen].astype(np.float32), nan=0.0, posinf=0.0, neginf=0.0)
        p_32 = np.concatenate(
            [
                d["landsat_thermal_10d"][chosen],
                d["terrain_morph_8d"][chosen],
                d["traffic_activity_8d"][chosen],
                d["alos_palsar_6d"][chosen],
            ],
            axis=1,
        ).astype(np.float32)
        p_32 = np.nan_to_num(p_32, nan=0.0, posinf=0.0, neginf=0.0)

        emb_2bs_all.append(e_2bs)
        emb_mon_all.append(e_mon)
        plug_32_all.append(p_32)

        for local_i, px_idx in enumerate(chosen):
            wc_code = int(wc[px_idx])
            jrc_val = int(jrc[px_idx])
            jrc_cls = "Permanent Water" if jrc_val >= 50 else ("Seasonal Water" if jrc_val >= 2 else "Dry Land")
            site_idx_all.append(s_i)
            unif_all.append(int(unif[px_idx] > 0))
            pixels.append({
                "pixel_id": f"{site['site_id']}_px{local_i:02d}",
                "site_id": site["site_id"],
                "region": site["region"],
                "state": site["state"],
                "lon": _r(site["lon"] - 0.05 + (float(sx[px_idx]) / 1000.0) * 0.10, 5),
                "lat": _r(site["lat"] + 0.05 - (float(sy[px_idx]) / 1000.0) * 0.10, 5),
                "row": int(sy[px_idx]),
                "col": int(sx[px_idx]),
                "ssl_uniform": int(unif[px_idx] > 0),
                "worldcover_code": wc_code,
                "worldcover_label": WORLDCOVER_LABELS.get(wc_code, f"Class_{wc_code}"),
                "jrc_occ": jrc_val,
                "jrc_class": jrc_cls,
                "emb_2bs_128d": _r_list(e_2bs[local_i], 3),
                "emb_monsoon_64d": _r_list(e_mon[local_i, :64], 3),
                "plugin_za32": _r_list(p_32[local_i], 4),
            })

    E_2bs = np.vstack(emb_2bs_all)
    E_mon = np.vstack(emb_mon_all)
    P_32 = np.vstack(plug_32_all)
    s_arr = np.asarray(site_idx_all)
    u_arr = np.asarray(unif_all) > 0

    site_means = []
    within_vars = []
    for s_i in np.unique(s_arr):
        m = (s_arr == s_i) & u_arr
        sub = P_32[m].astype(np.float64)
        site_means.append(np.mean(sub, axis=0))
        within_vars.append(np.var(sub, axis=0, ddof=1))
    vb = np.var(np.stack(site_means, axis=0), axis=0, ddof=1)
    vw = np.mean(np.stack(within_vars, axis=0), axis=0)
    sample_icc = np.clip(np.where(vb + vw > 1e-12, vb / np.maximum(vb + vw, 1e-12), 0.0), 0.0, 1.0)

    g3 = json.loads((GEOPLUGIN_ROOT / "datasets" / "v0.3.0" / "geoplugin_v030_validation_report.json").read_text(encoding="utf-8"))
    pan_flagged = set(g3["channel_icc_projection_audits"]["pan_india_48train_za32"]["projected_channel_indices"])
    P_32_proj = P_32.copy()
    for s_i in np.unique(s_arr):
        m_all = s_arr == s_i
        m_ref = m_all & u_arr
        for ch_i in pan_flagged:
            P_32_proj[m_all, ch_i] = P_32[m_all, ch_i] - float(np.mean(P_32[m_ref, ch_i]))

    pca3_wc_base, pca3_wc_fused = _compute_3d_pca_pair(E_2bs, np.hstack([E_2bs, P_32_proj]))
    aw_idxs = list(range(10, 32))
    pca3_mon_base, pca3_mon_fused = _compute_3d_pca_pair(E_mon, np.hstack([E_mon, P_32_proj[:, aw_idxs]]))

    for i, px in enumerate(pixels):
        px["pca3_wc_base"] = _r_list(pca3_wc_base[i], 3)
        px["pca3_wc_fused"] = _r_list(pca3_wc_fused[i], 3)
        px["pca3_monsoon_base"] = _r_list(pca3_mon_base[i], 3)
        px["pca3_monsoon_fused"] = _r_list(pca3_mon_fused[i], 3)

    uscrn_plug_dir = GEOPLUGIN_ROOT / ".local" / "plugin_shards" / "uscrn"
    uscrn_nisar_dir = NISAR_ROOT / ".local" / "wave3_shards" / "uscrn"
    if not uscrn_nisar_dir.is_dir():
        cand = sorted((NISAR_ROOT / ".local").rglob("AL_Brewton_3_NNE.npz"))
        if cand:
            uscrn_nisar_dir = cand[0].parent

    uscrn_rows: list[dict[str, Any]] = []
    nr = json.loads(_resolve_nisar_report().read_text(encoding="utf-8"))
    st_meta = {s["station_slug"]: s for s in nr.get("uscrn_stations_summary", [])}

    for p_file in sorted(uscrn_plug_dir.glob("*.npz")):
        sid = p_file.stem
        dp = np.load(p_file, allow_pickle=False)
        n_file = uscrn_nisar_dir / p_file.name
        if not n_file.is_file():
            continue
        dn = np.load(n_file, allow_pickle=False)
        ov_uscrn = dn["overpass_uscrn"]
        ov_sme2 = dn["overpass_sme2"]
        ov_gcov = dn["overpass_gcov_feats"]
        ov_met = dp["overpass_met_causal_8d"]
        ov_lst = dp["overpass_landsat_causal_3d"]
        stats12 = dn["nisar_stats_12d"]
        terr8 = dp["terrain_morph_8d"]
        emb_l = dn["emb_v2_2B_L_full2026"]
        n_ov = min(len(ov_uscrn), len(ov_met), len(ov_gcov))
        meta = st_meta.get(sid, {})
        for k in range(n_ov):
            vwc = float(ov_uscrn[k, 0])
            if not (math.isfinite(vwc) and 0.0 <= vwc <= 0.75):
                continue
            sme2_v = float(ov_sme2[k, 0]) if (k < len(ov_sme2) and math.isfinite(float(ov_sme2[k, 0])) and float(ov_sme2[k, 0]) >= 0.0) else None
            sme2_q = int(round(float(ov_sme2[k, 1]))) if (k < len(ov_sme2) and math.isfinite(float(ov_sme2[k, 1]))) else None
            uscrn_rows.append({
                "station_id": sid,
                "state": str(meta.get("state", sid.split("_")[0])),
                "lon": _r(float(meta.get("lon", 0.0)), 4),
                "lat": _r(float(meta.get("lat", 0.0)), 4),
                "overpass_idx": k,
                "vwc_5cm_m3m3": _r(vwc, 4),
                "sme2_200m_m3m3": _r(sme2_v, 4) if sme2_v is not None else None,
                "sme2_bit0_recommended": bool(sme2_v is not None and sme2_q is not None and (sme2_q & 1) == 0),
                "emb_2bl_32d": _r_list(emb_l[:32], 3),
                "gcov_overpass_9d": _r_list(ov_gcov[k], 4),
                "nisar_stats_12d": _r_list(stats12, 4),
                "terrain_morph_8d": _r_list(terr8, 4),
                "met_causal_8d": _r_list(ov_met[k], 4),
                "landsat_causal_3d": _r_list(ov_lst[k], 4),
            })

    return {
        "schema": "geoplugin_verified_sample_cohort_v2",
        "author": "Amit Kumar <k.a.m.i.t@protonmail.com>",
        "license": "AGPL-3.0-or-later",
        "source_note": "Stratified real 10 m pixels from 6 spatially separated Indian landscapes (Pan-India 108-site cohort) and real 2026 NOAA USCRN 5 cm soil-moisture overpasses (12 CONUS stations).",
        "plugin_za32_channel_names": ZERO_ACCOUNT_FINE_32D_NAMES,
        "pan_india_48train_projected_indices": sorted(pan_flagged),
        "pan_india_48train_icc_per_channel": g3["channel_icc_projection_audits"]["pan_india_48train_za32"]["train_icc_per_channel"],
        "sample_6site_icc_per_channel": [_r(v, 4) for v in sample_icc],
        "nisar_stats_12d_names": NISAR_STATS_12D_NAMES,
        "met_causal_8d_names": MET_CAUSAL_8D_NAMES,
        "landscapes": SAMPLE_LANDSCAPES,
        "pixels": pixels,
        "uscrn_overpasses": uscrn_rows,
    }


def main() -> int:
    PUBLIC_DATA_DIR.mkdir(parents=True, exist_ok=True)
    NOTEBOOK_PUBLIC_DIR.mkdir(parents=True, exist_ok=True)

    summary = _extract_study_summary()
    summary_path = PUBLIC_DATA_DIR / "verified_study_summary.json"
    summary_text = json.dumps(summary, separators=(",", ":"))
    if "/home/" in summary_text:
        raise RuntimeError("Absolute /home/ path leaked into verified_study_summary.json")
    summary_path.write_text(summary_text + "\n", encoding="utf-8")

    sample = _extract_verified_pixels_and_uscrn()
    sample_path = PUBLIC_DATA_DIR / "verified_geoplugin_sample.json"
    sample_text = json.dumps(sample, separators=(",", ":"))
    if "/home/" in sample_text:
        raise RuntimeError("Absolute /home/ path leaked into verified_geoplugin_sample.json")
    sample_path.write_text(sample_text + "\n", encoding="utf-8")
    shutil.copy2(sample_path, NOTEBOOK_PUBLIC_DIR / "verified_geoplugin_sample.json")

    print(json.dumps({
        "summary_bytes": summary_path.stat().st_size,
        "sample_bytes": sample_path.stat().st_size,
        "n_primary_tests": len(summary["primary_tests"]),
        "n_pixels": len(sample["pixels"]),
        "n_uscrn_overpasses": len(sample["uscrn_overpasses"]),
    }, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
