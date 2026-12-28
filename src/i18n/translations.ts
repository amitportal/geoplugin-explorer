// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Bilingual English (en) & Hindi (hi) copy, tooltips, role guidance, and Quick Tour content
 * for GeoPlugin & NISAR-TESSERA Explorer.
 *
 * Written in clear, direct, respectful prose for farmers, water/agriculture offices,
 * students, journalists, GIS engineers, and Earth-observation researchers alike.
 *
 * Author: Amit Kumar <k.a.m.i.t@protonmail.com>
 */

export type LangId = 'en' | 'hi';

export interface TourStepDef {
  id: string;
  tab: 'physics' | 'workbench' | 'marimo' | 'letter' | 'study';
  selector: string;
  title: string;
  body: string;
}

export interface GlossaryItemDef {
  term: string;
  body: string;
}

export interface StoryCardDef {
  badge: string;
  title: string;
  body: string;
}

export interface TranslationPack {
  // Brand & Top Bar
  brandTitle: string;
  brandBadge: string;
  copyLinkBtn: string;
  linkCopiedBtn: string;
  helpBtn: string;
  // 5 Primary Top Tabs
  tab1: string;
  tab1HomeTag: string;
  tab2: string;
  tab3: string;
  tab4: string;
  tab5: string;
  // Help Menu & First-Visit Banner
  helpMenuTitle: string;
  startTourBtn: string;
  helpMenuTabsHeading: string;
  helpMenuTipsHeading: string;
  helpTip1: string;
  helpTip2: string;
  helpTip3: string;
  firstVisitMsg: string;
  firstVisitStart: string;
  firstVisitDismiss: string;
  tourBack: string;
  tourNext: string;
  tourFinish: string;
  tourSkip: string;
  tourStepOf: (cur: number, total: number) => string;
  // Home Hero (Inside Tab 1)
  homeEyebrow: string;
  homeTitle: string;
  homeSubtitle: string;
  homeQuickStartHeading: string;
  qs1Title: string;
  qs1Desc: string;
  qs2Title: string;
  qs2Desc: string;
  qs3Title: string;
  qs3Desc: string;
  qs4Title: string;
  qs4Desc: string;
  btnReadPreprint: string;
  btnReadAtbd: string;
  btnNisarSdk: string;
  btnZenodoData: string;
  btnTakeTour: string;
  glossaryBtn: string;
  glossaryTitle: string;
  glossarySubtitle: string;
  glossaryClose: string;
  glossaryItems: GlossaryItemDef[];
  story60Heading: string;
  story60Cards: [StoryCardDef, StoryCardDef, StoryCardDef];
  t1PrivacyBadge: string;
  t1RegimeOptions: Record<'monsoon' | 'wc' | 'jrc', string>;
  t1StreamOptions: Record<'all' | 'alos' | 'terrain' | 'traffic' | 'thermal', string>;
  t1ColorOptions: Record<'label' | 'channel', string>;
  t1AllSitesOpt: string;
  // Role Focus Bar
  roleLabel: string;
  roleAll: string;
  roleFarmer: string;
  roleGis: string;
  roleResearch: string;
  roleMessages: Record<'all' | 'farmer' | 'gis' | 'research', string>;
  // Tab 1 Cards & Controls
  t1StackTitle: string;
  t1StackLead: string;
  t1LayerSep: string;
  t1EmbedTitle: string;
  t1EmbedLead: string;
  t1RegimeLabel: string;
  t1SiteLabel: string;
  t1BlendLabel: string;
  t1StreamLabel: string;
  t1ChannelLabel: string;
  t1ColorLabel: string;
  t1PctLabel: string;
  t1AnimateBtn: string;
  t1JumpMarimoBtn: string;
  t1ThreeSatTitle: string;
  t1ThreeSatLead: string;
  t1CloudLabel: string;
  t1CanopyLabel: string;
  t1MoistureLabel: string;
  t1VillageTitle: string;
  t1VillageLead: string;
  t1Btn200m: string;
  t1Btn10m: string;
  t1RainShiftLabel: string;
  t1TimelineTitle: string;
  t1TimelineLead: string;
  t1EventDayLabel: string;
  t1StreamsTitle: string;
  t1StreamsLead: string;
  t1Nisar12Title: string;
  // Tab 2 Workbench
  t2Title: string;
  t2Lead: string;
  t2RegNameLabel: string;
  t2ContribLabel: string;
  t2ContribPlaceholder: string;
  t2CredModeLabel: string;
  t2ApiBaseLabel: string;
  t2CredZero: string;
  t2CredShared: string;
  t2CredByok: string;
  t2OptOutHtml: string;
  t2AckSharedHtml: string;
  t2BtnStream: string;
  t2Btn6Site: string;
  t2BtnUscrn: string;
  t2BtnVillage: string;
  t2StatusReady: string;
  t2UploadTitle: string;
  t2BtnUpload: string;
  t2CatalogTitle: string;
  t2CatalogLead: string;
  t2BtnRefreshCatalog: string;
  t2MapSimTitle: string;
  t2AuditTitle: string;
  t2ResultsTitle: string;
  t2BtnDlTif: string;
  t2BtnDlManifest: string;
  t2BtnDlSafetensors: string;
  t2BtnDlCsv: string;
  t2BtnDlGeojson: string;
  t2BtnKmeans: string;
  t2PreviewSimilarity: string;
  t2PreviewKmeans: string;
  t2PreviewPred: string;
  t2PreviewScatterReg: string;
  t2PreviewScatterFeat: string;
  t2TapHint: string;
  t2BasemapSat: string;
  t2BasemapStreets: string;
  t2BasemapNone: string;
  t2OpacityLabel: string;
  t2SpotPromptTitle: string;
  t2SpotPromptBody: string;
  t2SimLegend: string;
  t2KmeansLegend: string;
  // Tab 3 Interactive Tutorial & Marimo Lab
  t3Title: string;
  t3Lead: string;
  t3CopyScenarioBtn: string;
  t3FullscreenBtn: string;
  t3CopyUvBtn: string;
  t3BannerHtml: string;
  t3ShowCodeBtn: string;
  t3HideCodeBtn: string;
  t3TutorialStripLabel: string;
  t3ScenarioStripLabel: string;
  t3BootMsg: string;
  t3LessonPills: Record<'1' | '2' | '3' | '4' | '5' | '6', string>;
  // Tab 4 Open Letter
  t4Title: string;
  t4Lead: string;
  t4LetterBodyHtml: (
    sdkUrl: string,
    zenodoUrl: string,
    zenodoDoi: string,
    canonicalUrl: string,
    atbdUrl: string,
    atbdDoi: string,
  ) => string;
  t4CopyLetterBtn: string;
  t4ShareX: string;
  t4ShareLi: string;
  t4ShareWa: string;
  t4ShareMail: string;
  t4DlMd: string;
  t4PrintPdf: string;
  t4SignTitle: string;
  t4SigCountLabel: string;
  t4SigCountNote: string;
  t4FullNameLabel: string;
  t4FullNamePlaceholder: string;
  t4RoleLabel: string;
  t4OrgLabel: string;
  t4OrgPlaceholder: string;
  t4CountryLabel: string;
  t4CountryPlaceholder: string;
  t4CommentLabel: string;
  t4CommentPlaceholder: string;
  t4PublicCheck: string;
  t4SubmitSignBtn: string;
  t4WallTitle: string;
  // Tab 5 Study, Planner & Media
  t5ScoreTitle: string;
  t5ScoreLead: string;
  t5BtnOverview: string;
  t5BtnAll36: string;
  t5BtnIcc: string;
  t5AdvisorTitle: string;
  t5CopyAdvisorBtn: string;
  t5CopyPlannerBtn: string;
  t5GoalLabel: string;
  t5AreaLabel: string;
  t5StackLabel: string;
  t5DeepLinksTitle: string;
  t5DeepLinksLead: string;
  t5MediaTitle: string;
  t5MediaLead: string;
  t5DlGif: string;
  t5DlPng: string;
  t5CopyCaption: string;
  t5CaptionCopied: string;
  t5OpenLesson: string;
  t5ScoreOverviewHtml: string;
  t5Advisories: Record<string, { cls: string; badge: string; body: string }>;
  t5GoalOptions: Record<string, string>;
  t5StackOptions: Record<'za_aw22' | 'za_fine32' | 'nisar_fine38', string>;
  t5PlannerVolLabel: string;
  t5PlannerVolNote: (km2: string) => string;
  t5PlannerCpuLabel: string;
  t5PlannerCpuNote: string;
  // Contextual Help Tooltips
  tips: Record<string, string>;
  // Guided Quick Tour Steps
  tourSteps: TourStepDef[];
}

export const TRANSLATIONS: Record<LangId, TranslationPack> = {
  en: {
    brandTitle: 'GeoPlugin & NISAR-TESSERA',
    brandBadge: 'EarthArXiv 10.31223/X5FV7Q · 120 Sites',
    copyLinkBtn: 'Copy Link',
    linkCopiedBtn: 'Link Copied!',
    helpBtn: 'Help',
    tab1: '1. 3D Stack & Physics',
    tab1HomeTag: 'Home',
    tab2: '2. Region Explorer & WASM Workbench',
    tab3: '3. Interactive Tutorial & Marimo Lab',
    tab4: '4. Open Letter to NASA & ISRO',
    tab5: '5. 120-Site Study, Planner & Media',
    helpMenuTitle: 'Explorer Help & Quick Guide',
    startTourBtn: 'Start 1-Minute Quick Tour',
    helpMenuTabsHeading: 'Jump to Any Section',
    helpMenuTipsHeading: 'Helpful Tips',
    helpTip1: '100% client-side privacy: every map transform, filter, and Python cell runs on your own device CPU — never on our servers.',
    helpTip2: 'Drag any 3D canvas to rotate it; double-click pixels on the Tab 2 map for instant similarity search.',
    helpTip3: 'In Tab 3 (Marimo Lab), cells run automatically on load. Press Ctrl+. (or ⌘+.) anytime to inspect and edit the live Python code.',
    firstVisitMsg: 'Welcome to GeoPlugin & NISAR-TESSERA Explorer. Take a quick 1-minute interactive tour to see how every tab works.',
    firstVisitStart: 'Start Quick Tour',
    firstVisitDismiss: 'Dismiss',
    tourBack: 'Back',
    tourNext: 'Next',
    tourFinish: 'Finish Tour',
    tourSkip: 'Close',
    tourStepOf: (cur, total) => `Step ${cur} of ${total}`,
    homeEyebrow: 'Open Scientific Companion · EarthArXiv 10.31223/X5FV7Q & 10.31223/X51N89 · Zenodo 48-Site Archive · AGPL-3.0-or-later',
    homeTitle: 'See Wet Soil, Monsoon Farms & Forests at 10 m Resolution — Without Retraining Giant AI Models',
    homeSubtitle:
      'Attach free radar, terrain slope, thermal cooling, and OpenStreetMap road layers directly beside frozen 10 m TESSERA v2.0 satellite embeddings on an ordinary laptop or web browser. Explore live 3D physics below, test any district or village on your own machine, walk through our 6-step tutorial, or join our Open Letter to NASA & ISRO.',
    homeQuickStartHeading: 'Choose Where to Start',
    qs1Title: 'Explore 3D Satellite Physics',
    qs1Desc: 'See how 24.2 cm NISAR L-band radar penetrates clouds and senses canopy structure and surface moisture right on this Home page.',
    qs2Title: 'Test Any Village or District',
    qs2Desc: 'Auto-download free DEM, roads, and rainfall locally on your CPU and export preview GeoTIFFs, .geoplugin.json manifests, and .safetensors readouts.',
    qs3Title: '6-Step Interactive Tutorial',
    qs3Desc: 'Learn how the 120-site study works with animations, intuition checks, and live auto-running Python.',
    qs4Title: 'Open Letter to NASA & ISRO',
    qs4Desc: 'Support ready-to-use 10 m seasonal NISAR maps so district offices and communities can use them directly.',
    btnReadPreprint: 'Read Benchmark (10.31223/X5FV7Q)',
    btnReadAtbd: 'NISAR ATBD (10.31223/X51N89)',
    btnNisarSdk: 'NISAR SDK (GitHub)',
    btnZenodoData: '48-Site Data (Zenodo)',
    btnTakeTour: 'Take Quick Tour',
    glossaryBtn: 'Key Terms Glossary',
    glossaryTitle: 'Key Terms & Concepts',
    glossarySubtitle: 'Clear one-sentence definitions for every satellite, metric, and layer name used across this explorer.',
    glossaryClose: 'Close',
    glossaryItems: [
      {
        term: 'TESSERA v2.0 (Frozen 10 m Host Map)',
        body: 'An open planetary satellite map that summarizes one full year of Sentinel-1 and Sentinel-2 observations into 128 numbers for every 10 m × 10 m ground square. We keep its 2B-S (7.11M-param) and 2B-L (43.83M-param) student checkpoints 100% frozen.',
      },
      {
        term: 'NASA-ISRO NISAR & 24.2 cm L-Band Radar',
        body: 'A free global radar satellite (launched July 2025; 2026 science observations evaluated here) using 24.2 cm waves that travel through clouds and respond to canopy structure, standing water, and near-surface soil moisture under suitable conditions.',
      },
      {
        term: 'GeoPlugin (Tile-Boundary Physical Layer)',
        body: 'Any free physical or road map (radar, 30 m hill slope, 210 m local cooling, OpenStreetMap roads) aligned onto the exact same 10 m integer UTM grid beside frozen TESSERA — zero AI retraining required.',
      },
      {
        term: 'Site ICC & Regional Shortcut Check (ChannelICCProjector)',
        body: 'Site Intraclass Correlation (0 to 1) checks whether a measurement mostly reflects distant regional climate (high ICC ≥ 0.50) or local ground physics. Subtracting each tile’s unlabeled average prevents climate memorization.',
      },
      {
        term: 'NISAR_Stats_12D (12 Deterministic Radar Formulas)',
        body: 'Twelve arithmetic summaries of repeat 12-day radar passes (averages, seasonal swings, vegetation ratio, slope adjustment, and 12–36 day stillness). On 11 of 12 buried soil-moisture stations, these 12 numbers beat a 752,545-parameter neural network.',
      },
      {
        term: '10 m Integer UTM Grid Alignment',
        body: 'Every added layer is snapped to exact 10-metre whole-number map coordinates so farm bunds, ponds, and roads never drift by half a pixel between satellites.',
      },
      {
        term: 'Study Accuracy Metrics (Macro-F1, RMSE, Rank rho)',
        body: 'Macro-F1 (0 to 1, higher is better) measures balanced land-cover accuracy across rare and common classes. RMSE (lower is better) measures soil-moisture error in m³/m³. Spearman rho (higher is better) checks whether taller forests rank above shorter ones inside each site.',
      },
      {
        term: 'Tiny .safetensors Readout Bundle (3.7–13.1 KB)',
        body: 'The compiled downstream linear readout weights exported from your browser or laptop (3.7–13.1 KB across all 8 study readouts; 13.1 KB for P6.3), carrying exact channel order and tile-centring flags and running offline in under 1 millisecond.',
      },
    ],
    story60Heading: 'This Research in 60 Seconds — Problem, Method & Verified 120-Site Findings',
    story60Cards: [
      {
        badge: '1 · The Problem',
        title: 'Monsoon Clouds Blind Optical AI — & Retraining Needs Supercomputers',
        body: 'Daylight satellite cameras turn blank white under India’s 4-month monsoon clouds. Meanwhile, whenever a new radar satellite like NASA-ISRO NISAR delivers observations, retraining a global Earth foundation model (TESSERA) takes data-center GPUs that district offices and university labs do not have.',
      },
      {
        badge: '2 · Our Method (GeoPlugin)',
        title: 'Snap Free Physical Layers Beside a Frozen 10 m Atlas',
        body: 'Keep TESSERA’s 10 m map 100% frozen. Align free 24.2 cm radar, 30 m hill slope & drainage, 210 m local crop cooling, and OpenStreetMap roads onto the exact same 10 m integer UTM grid, audit regional climate shortcuts (Site ICC), and fit a 3.7–13.1 KB linear readout on an ordinary laptop CPU.',
      },
      {
        badge: '3 · What 120 Sites Proved',
        title: 'Confirmed Wins Across 36 Locked Tests — & Honest Limits',
        body: 'Monsoon clouds: improved 45/48 Indian landscapes using 6.20 MiB mixed median free data/tile (n = 103). 5 cm soil moisture: 12 simple radar formulas beat a 752k-parameter neural network on 11/12 USCRN stations, and a 10 m grid splits each 200 m cell into 400 squares alongside lower pooled error on matched frames (n = 70). 3D forests: improved 15/15 sites. Honest limits (coarse uncentred weather, FiLM, stale crop labels) are published openly.',
      },
    ],
    t1PrivacyBadge: '100% Browser CPU & WASM',
    t1RegimeOptions: {
      monsoon: 'Monsoon Cloud Blackout — No Sunlight Camera (+22 All-Weather Layers)',
      wc: 'Full-Year Land Cover — Laptop 2B-S Model (+32 Free Layers)',
      jrc: 'Surface Water Regimes (JRC 1984–2024)',
    },
    t1StreamOptions: {
      all: 'All Added Physical & Road Layers',
      alos: 'L-Band Radar Mosaic — ALOS (6 Layers)',
      terrain: '30 m Hill Slope & Drainage — DEM (8 Layers)',
      traffic: 'OpenStreetMap Roads & Rail (8 Layers)',
      thermal: 'Landsat Surface Heat & Local Cooling (10 Layers)',
    },
    t1ColorOptions: {
      label: 'Real Ground Land-Cover Class',
      channel: 'Selected Physical Layer Value (Heatmap)',
    },
    t1AllSitesOpt: 'All 6 Verified Indian Landscapes (360 pixels)',
    roleLabel: 'Focus by Role:',
    roleAll: 'All Visitors',
    roleFarmer: 'Agriculture & Rural Water',
    roleGis: 'GIS & Hydrology Engineers',
    roleResearch: 'Earth Science & ML',
    roleMessages: {
      all: 'Explore the 3D multi-sensor stack and satellite physics right below, test any region locally in Tab 2, walk through the 6-step Interactive Tutorial in Tab 3, or read and sign the NASA & ISRO Open Letter in Tab 4.',
      farmer: 'Agriculture, FPOs & Village Water Teams: Monsoon clouds block daylight satellite cameras for four months. Our 120-site tests confirm that adding zero-account all-weather radar, terrain slopes, and roads (6.20 MiB mixed median per 11 km block) beside 10 m TESSERA restores monsoon land mapping on 45 of 48 Indian landscapes and runs offline on a smartphone in under 1 ms.',
      gis: 'GIS & Hydrology Practitioners: Auto-download Copernicus DEM, OpenStreetMap corridors, NASA POWER, and local NASA radar test-case baselines right inside Tab 2, audit the 16-field .geoplugin.json contract and 10 m UTM snapping, and export WGS84 preview Float32 GeoTIFFs for QGIS plus 3.7–13.1 KB self-contained .safetensors readout weights.',
      research: 'Earth Observation & ML Researchers: Inspect all 36 locked primary tests (10 confirmed candidate wins — 10/26 multi-sensor Holm wins with 0 multi-sensor losses — plus 1 confirmed H2 loss for the learned sidecar and 25 unconfirmed, 0.0-diff CPU replay), compare unprojected vs ChannelICCProjector stacks live in the WebAssembly Marimo lab (Tab 3), and review simpler baselines and nulls transparently.',
    },
    t1StackTitle: '3D Tile-Boundary Plugin Stack (Drag to Orbit)',
    t1StackLead: 'Watch how physical and road-corridor layers snap onto the exact 10 m integer UTM grid beside frozen TESSERA v2.0 without modifying a single backbone weight.',
    t1LayerSep: 'Layer Separation (Slide left to snap onto 10 m grid)',
    t1EmbedTitle: '3D Embedding Morph & Added-Number Filter',
    t1EmbedLead: 'Real verified pixels across 6 Indian landscapes. Filter by scenario, landscape, and any added physical or road number to see how classes separate in 3D space.',
    t1RegimeLabel: 'Scenario Regime',
    t1SiteLabel: 'Landscape Filter',
    t1BlendLabel: 'Plugin Blend Weight',
    t1StreamLabel: 'Added-Number Stream',
    t1ChannelLabel: 'Inspect Added Number',
    t1ColorLabel: 'Color 3D Cloud By',
    t1PctLabel: 'Highlight Percentile Window',
    t1AnimateBtn: 'Animate 0% → 100% Separation',
    t1JumpMarimoBtn: 'Open This Exact Filter in Marimo Lab →',
    t1ThreeSatTitle: 'Why Three Satellites Work Better Than One',
    t1ThreeSatLead: 'Adjust monsoon clouds, crop canopy, and topsoil wetness to compare sunlight cameras (Sentinel-2), 5.55 cm radar (Sentinel-1), and 24.2 cm L-band radar (NASA-ISRO NISAR).',
    t1CloudLabel: 'Monsoon Cloud Cover',
    t1CanopyLabel: 'Crop / Tree Canopy Density',
    t1MoistureLabel: 'Topsoil Wetness (top 5 cm)',
    t1VillageTitle: '400× Finer 10 m Pixel Grid & Lower Pooled Moisture Error',
    t1VillageLead: 'Official NASA 200 m L3_SME2 averages 4 hectares (~10 acres) into 1 value, whereas a 10 m grid contains 400 cells per 200 m square. In our retrospective USCRN 5 cm probe benchmark, adding multi-sensor GeoPlugins lowered descriptive pooled RMSE from 0.11745 to 0.0870 m³/m³ on identical quality-checked frames (n = 70; 5/7 stations, exploratory p = 0.51562; 0.090 without GWETTOP).',
    t1Btn200m: 'Official 200 m Pixel (1 value)',
    t1Btn10m: '10 m TESSERA + GeoPlugin (400 values)',
    t1RainShiftLabel: 'Monsoon Rain Shift',
    t1TimelineTitle: 'Repeat-Pass Ploughing, Flooding & Harvest Detection',
    t1TimelineLead: 'NISAR passes every 12 days. Slide the field disturbance day to watch backscatter (GCOV) and 12-day ground stillness (GUNW coherence) summarize into deterministic physics numbers.',
    t1EventDayLabel: 'Plough / Flood / Harvest Day',
    t1StreamsTitle: 'All 8 Public Data Streams & The 12 NISAR_Stats_12D Numbers',
    t1StreamsLead: 'Click any of our 8 evaluated public streams (or the 12 zero-training NISAR formulas below) to inspect its spatial class, measured site ICC across 108 Indian landscapes, download size, and attachment rule.',
    t1Nisar12Title: 'Inside NISAR_Stats_12D (Beat a 752,545-Param Neural Encoder on 11/12 USCRN Stations)',
    t2Title: 'Auto-Download & Process Any Region on Earth (100% On Your Machine)',
    t2Lead: 'Every raster transform, 10 m UTM snap, bounds audit, ChannelICCProjector, K-means cluster, similarity search, and linear weight export executes directly inside your browser. Choose a region and data access mode below.',
    t2RegNameLabel: 'Region Name',
    t2ContribLabel: 'Contributor Name / Org (Optional)',
    t2ContribPlaceholder: 'e.g. District Water Office / Student',
    t2CredModeLabel: 'Data Access & Credential Mode',
    t2ApiBaseLabel: 'Companion API Base URL (for D1 Catalog & NASA Proxy)',
    t2CredZero: 'Zero-Account Public Streams (No Keys Needed: DEM, OSM, NASA POWER)',
    t2CredShared: 'Platform Shared NASA Credentials (Test Cases — Mandatory Open Sharing)',
    t2CredByok: 'Bring Your Own Credentials (Own NASA Earthdata / GEE / STAC Keys)',
    t2OptOutHtml: '<strong>Keep my analysis 100% private</strong> (do not store or share my processed results on the platform — available only when using your own credentials or zero-account local mode).',
    t2AckSharedHtml: 'I understand that using platform NASA test-case credentials runs processing locally on my machine and integrates my processed summary tile &amp; <code>.geoplugin.json</code> manifest into the public platform and <code>amitportal/geoplugin-explorer</code> GitHub repository by default.',
    t2BtnStream: 'Auto-Download & Process Region Locally',
    t2Btn6Site: 'Run Real 6-Landscape TESSERA vs +GeoPlugin & Compile .safetensors',
    t2BtnUscrn: 'Run Real 164-Overpass USCRN Soil Moisture Benchmark',
    t2BtnVillage: '1-Click 24×24 Village Grid Demo',
    t2StatusReady: 'Ready. Select any region above to auto-download public data locally, or run a verified study benchmark in one click.',
    t2UploadTitle: 'Or Load Your Own Local Satellite Files (100% Offline)',
    t2BtnUpload: 'Compute Features & Fit Local Probe',
    t2CatalogTitle: 'Community Contributed Regions Catalog',
    t2CatalogLead: 'Full exported GeoTIFF (.tif), .safetensors, CSV, and GeoJSON files stay on your device. Shared < 1.5 MB .geoplugin.json summary manifests and audit metrics are saved in Cloudflare D1, while verified multi-site benchmark shards are archived on Zenodo.',
    t2BtnRefreshCatalog: 'Refresh Catalog',
    t2MapSimTitle: 'Interactive Map — Click Any Spot to Inspect & Find Matching Places',
    t2AuditTitle: 'Bounds Audit, Stream Log & Sample Rows',
    t2ResultsTitle: 'Results',
    t2BtnDlTif: 'Download Preview Float32 GeoTIFF (.tif, WGS84)',
    t2BtnDlManifest: 'Download .geoplugin.json Manifest',
    t2BtnDlSafetensors: 'Download Compiled Weights (.safetensors)',
    t2BtnDlCsv: 'Download Features & Predictions (.csv)',
    t2BtnDlGeojson: 'Download GeoJSON (.geojson)',
    t2BtnKmeans: 'Auto-Cluster (Seeded K-Means)',
    t2PreviewSimilarity: 'Matching Places Map (Click Any Spot to Inspect)',
    t2PreviewKmeans: '4 Automatic Land-Type Zones (Unsupervised K-Means)',
    t2PreviewPred: 'Predicted Land-Cover Map (Local Linear Model)',
    t2PreviewScatterReg: 'Real Ground Sensor vs Local Model Prediction',
    t2PreviewScatterFeat: 'Physical Layer Comparison Scatter Plot',
    t2TapHint: 'Click or tap any spot on the map to see what is on the ground there and highlight all matching places.',
    t2BasemapSat: 'Satellite Photo',
    t2BasemapStreets: 'Streets & Villages',
    t2BasemapNone: 'Data Only',
    t2OpacityLabel: 'Overlay Opacity',
    t2SpotPromptTitle: 'Click or tap any spot on the map above',
    t2SpotPromptBody: 'See what physical traits sit on the ground there (wet soil, crops, forest, hills, roads), what share of this 11 km area matches it, and open the exact pin on Google Maps Satellite to check with your own eyes.',
    t2SimLegend: 'Red crosshair = clicked spot · Bright teal = strong physical match (≥70%) · Soft teal = moderate match (35–70%) · Transparent = different ground.',
    t2KmeansLegend: '4 unsupervised land-type zones grouped automatically on your device CPU (Seeded K-Means). Click any spot to inspect its traits.',
    t3Title: 'Interactive Step-by-Step Tutorial & Marimo Embedding Lab (Pyodide WASM)',
    t3Lead: 'Built with marimo and compiled to WebAssembly with automatic startup and autorun enabled (no manual play button needed). Follow the 6-step interactive tutorial with animations and intuition checks, or filter the physical and road numbers added to frozen TESSERA v2.0 and brush-select clusters live.',
    t3CopyScenarioBtn: 'Copy Lesson / Scenario Link',
    t3FullscreenBtn: 'Open Fullscreen WASM ↗',
    t3CopyUvBtn: 'Copy Local uv run marimo',
    t3BannerHtml: '<strong>Auto-runs automatically on your browser CPU</strong> — code is hidden by default for a clean tutorial &amp; app experience. Switch Python code back on anytime using the <strong>Show &amp; Edit Python Code</strong> button, or press <code>Ctrl+.</code> / <code>&#8984;+.</code> to inspect cells, edit formulas, and watch updated cells <strong>re-run automatically on your own device</strong>.',
    t3ShowCodeBtn: 'Show & Edit Python Code',
    t3HideCodeBtn: 'Hide Python Code (App View)',
    t3TutorialStripLabel: 'Interactive Tutorial:',
    t3ScenarioStripLabel: 'Direct Scenario:',
    t3BootMsg: 'Booting Pyodide WebAssembly notebook — cells auto-run automatically when Python finishes loading (~5–8 seconds on first visit, 100% client-side CPU).',
    t3LessonPills: {
      '1': 'Step 1: Three Eyes & Monsoon',
      '2': 'Step 2: Frozen Atlas + Plugins',
      '3': 'Step 3: Regional Shortcut (ICC)',
      '4': 'Step 4: 12 Stats Beat 752k Net',
      '5': 'Step 5: 3D Forests & Limits',
      '6': 'Step 6: Edit Python & Media Kit',
    },
    t4Title: 'Open Letter to NASA (ASF DAAC) & ISRO (NRSC Bhoonidhi)',
    t4Lead: 'A constructive, evidence-backed community request to turn open 2026 NISAR and Earth-observation archives into immediately usable 10 m infrastructure for district water offices, farming communities, and regional labs.',
    t4LetterBodyHtml: (sdkUrl, zenodoUrl, zenodoDoi, canonicalUrl, atbdUrl, atbdDoi) => `
      <p><strong>To:</strong> Leadership &amp; Data Distribution Teams, NASA Earth Science Division / Alaska Satellite Facility (ASF DAAC) and ISRO Earth Observation Applications / National Remote Sensing Centre (NRSC Bhoonidhi)</p>
      <p><strong>Subject:</strong> Making Open 2026 NISAR L-Band Radar Immediately Usable at 10-Metre Resolution Through Seasonal Summary COGs and Open Tile-Boundary Manifests</p>
      <p>Dear NASA and ISRO Teams,</p>
      <p>Making global 2026 NISAR L-band radar data free and open is an extraordinary service to public science. Yet across our 120-site empirical evaluation spanning 108 Indian landscapes and 12 NOAA USCRN buried soil-moisture stations (36 locked primary tests, bit-exact 0.0-diff CPU replay), we saw a wide practical gap between data being technically free and data being usable by state water offices, farming cooperatives, forestry teams, and regional universities without data-center GPUs.</p>
      <p>Today, extracting a single season of L-band backscatter and 12-to-36-day interferometric coherence over one 11 km block requires wrestling with 30 to 50 GB of raw HDF5 swaths or custom byte-range parsers (median 828.93 MiB total network transfer and 425.22 CPU s across 16 measured Indian tiles in our archive). At the same time, our study shows that twelve deterministic arithmetic summaries (<code>NISAR_Stats_12D</code>) beat a 752,545-parameter self-supervised neural encoder on 11 of 12 real 5 cm USCRN soil-moisture stations (0.1061 vs 0.1319 m&sup3;/m&sup3; mean station RMSE, Holm p = 0.00391) and, in our retrospective multi-sensor benchmark paired with frozen 10 m <code>TESSERA v2.0</code>, terrain, and pre-overpass meteorology, lower mean station RMSE from 0.1249 to 0.0893 m&sup3;/m&sup3; (Holm p = 0.00293; 0.0941 without modeled <code>GWETTOP</code>, exploratory p_raw = 0.00098; descriptive pooled RMSE 0.0870 vs 0.11745 for official 200 m <code>L3_SME2</code> on identical quality-checked frames, n = 70, 5/7 stations, exploratory p = 0.51562). Our standalone open-source Python SDK (<a href="${sdkUrl}" target="_blank" rel="noopener">nisar-tessera-sdk</a>, AGPL-3.0-or-later) demonstrates this end-to-end on one live 2026 F16 pass documented in the companion ATBD: streaming an Indian 0.1&deg; tile in 46.56 MiB with 0.0 float16 difference and exporting a ready-to-use 19.03 MiB 12-band Float32 COG paired with a validated <code>.geoplugin.json</code> manifest. All 48 processed benchmark sites are archived on <a href="${zenodoUrl}" target="_blank" rel="noopener">Zenodo (${zenodoDoi})</a> for offline replay without NASA credentials, and the companion Algorithm Theoretical Basis Document (ATBD) and Level-3 seasonal COG specification preprint is published on <a href="${atbdUrl}" target="_blank" rel="noopener">EarthArXiv (${atbdDoi})</a>.</p>
      <h3>Three Concrete, Low-Cost Public Data Releases We Respectfully Request</h3>
      <p><strong>1. Standard Level-3 Seasonal &amp; Annual 10 m <code>NISAR_Stats_12D</code> Cloud-Optimized GeoTIFFs (COGs):</strong> Publish pre-aggregated quarterly, monsoon-window (June 1 – October 15), and annual 12-band 10 m COGs snapped strictly to integer 10 m UTM tile grids (~15–20 MB per 0.1&deg; tile). Any district engineer or student could open cloud-penetrating L-band radar in QGIS, a browser, or an offline smartphone in seconds.</p>
      <p><strong>2. Per-Pass COG or Zarr Mirrors of Five Core <code>L2_GCOV</code> &amp; <code>L2_GUNW</code> Layers:</strong> Expose <code>HHHH</code>, <code>HVHV</code>, <code>rtcGammaToSigmaFactor</code>, the pixel validity mask, and <code>GUNW coherenceMagnitude</code> as standard COGs or Zarr arrays so flood, cyclone, and crop-window teams can compute custom date windows without specialized HDF5 B-tree readers.</p>
      <p><strong>3. Open <code>.geoplugin.json</code> Tile-Boundary Manifests Across EO &amp; Foundation-Model Archives:</strong> Encourage public satellite archives and Earth foundation model publishers (including GeoTessera) to ship 16-field <code>.geoplugin.json</code> manifests enforcing integer 10 m UTM origin snapping, metric-preserving physical units (avoiding unit-sphere decibel erasure), explicit validity masks, and label-blind uniform-pixel site <code>ICC</code> diagnostics.</p>
      <p>Open for endorsement and signatures from farmers, district engineers, hydrologists, educators, students, researchers, and citizens,<br/><em>Initiated by Amit Kumar (k.a.m.i.t@protonmail.com) · Evidence &amp; Open Explorer: ${canonicalUrl}</em></p>
    `,
    t4CopyLetterBtn: 'Copy Letter Link',
    t4ShareX: 'Share on X',
    t4ShareLi: 'Share on LinkedIn',
    t4ShareWa: 'Share on WhatsApp',
    t4ShareMail: 'Share via Email',
    t4DlMd: 'Download Letter (.md)',
    t4PrintPdf: 'Print / Save PDF',
    t4SignTitle: 'Sign This Open Letter',
    t4SigCountLabel: 'Verified Signatures Recorded',
    t4SigCountNote: 'Stored in Cloudflare D1 · Public wall or count-only choice respected',
    t4FullNameLabel: 'Full Name *',
    t4FullNamePlaceholder: 'Your name',
    t4RoleLabel: 'Background / Role *',
    t4OrgLabel: 'Organization, University, FPO, or District',
    t4OrgPlaceholder: 'e.g. Krishi Vigyan Kendra, University, or Independent',
    t4CountryLabel: 'Country *',
    t4CountryPlaceholder: 'e.g. India, United States, Kenya',
    t4CommentLabel: 'Optional Note (Why 10 m Seasonal COGs Matter to Your Work)',
    t4CommentPlaceholder: 'Optional short note (max 400 chars)',
    t4PublicCheck: 'Display my name, role, and organization publicly on the signatory wall (uncheck for count-only privacy)',
    t4SubmitSignBtn: 'Sign Open Letter to NASA & ISRO',
    t4WallTitle: 'Public Signatory Wall',
    t5ScoreTitle: 'Verified 120-Site, 36-Primary-Test Scorecard (0.0-Diff CPU Replay)',
    t5ScoreLead: '108 Indian landscapes across 21 states (36 core + 72 Pan-India expansion) + 12 USCRN stations across 8 real public streams. Across 36 locked tests: 10 confirmed multi-sensor Holm wins (0 multi-sensor losses), 1 confirmed H2 loss (learned sidecar vs 12 stats), and 25 unconfirmed.',
    t5BtnOverview: 'Key Findings Overview',
    t5BtnAll36: 'All 36 Locked Tests (Technical)',
    t5BtnIcc: 'Empirical Site ICC Table (108 Sites)',
    t5AdvisorTitle: 'Honest Task Suitability Advisor & Hardware / Offline-Phone Planner',
    t5CopyAdvisorBtn: 'Copy Advisor Link',
    t5CopyPlannerBtn: 'Copy Planner Link',
    t5GoalLabel: 'Select Your Field or Research Goal',
    t5AreaLabel: 'Area Side Length (km)',
    t5StackLabel: 'Plugin Stack',
    t5DeepLinksTitle: 'Shareable Deep Links Directory (1-Click Copy)',
    t5DeepLinksLead: 'Share direct links straight into any tab, interactive tutorial lesson, Marimo scenario, scorecard view, or the Open Letter.',
    t5MediaTitle: 'Public Diagrams & Animated Explainers (Free Under AGPL-3.0)',
    t5MediaLead: 'All 300-DPI diagrams and looping GIFs summarize the verified 120-site, 36-primary-test GeoPlugin & NISAR-TESSERA study (AGPL-3.0-or-later).',
    t5DlGif: 'Download GIF',
    t5DlPng: 'Download PNG',
    t5CopyCaption: 'Copy News/Social Caption',
    t5CaptionCopied: 'Caption Copied!',
    t5OpenLesson: 'Open Interactive Lesson →',
    t5ScoreOverviewHtml: `
      <table>
        <thead><tr><th>Real-World Test (120 Sites, 8 Streams)</th><th>Verified Result (Mean Site Score Tested; Pooled Labeled Separately)</th><th>Honest Verdict</th></tr></thead>
        <tbody>
          <tr><td><strong>Monsoon Cloud Blackout (0-S2)</strong><br/>48 Indian test sites (32 expansion-only)</td><td><code>ZeroAccount_AllWeather_22D</code> (6.20 MiB mixed med., n=103) lifted mean site F1 <code>0.1840 &rarr; 0.2687</code> (45/48 sites; pooled <code>0.2754 &rarr; 0.3730</code>; non-ALOS terrain+roads alone +0.0527; Wave-3 reanalysis). Core <code>2026 NISAR</code> stack (zero ALOS) lifted 15/16 sites (<code>0.1553 &rarr; 0.2313</code>).</td><td><span class="pill pill-ok">Confirmed Win (P2.1 &amp; P5.2)</span></td></tr>
          <tr><td><strong>Retrospective 5 cm Topsoil Moisture</strong><br/>12 USCRN stations, 164 passes</td><td>12 zero-training NISAR stats beat a 752,545-param neural encoder on 11/12 stations (site RMSE <code>0.1061</code> vs <code>0.1319 m³/m³</code>, <code>H2.3 p_holm = 0.00391</code>). Retrospective multi-sensor fusion cut site RMSE <code>0.1249 &rarr; 0.0893</code> (<code>P2.4 p_holm = 0.00293</code>; <code>0.0941</code> without <code>GWETTOP</code>, exploratory <code>p_raw = 0.00098</code>; descriptive pooled <code>0.0870</code> vs NASA <code>200 m SME2</code> <code>0.11745</code> on n=70, 5/7 stations, exploratory <code>p = 0.51562</code>; past-only <code>Met_Causal_8D</code> alone: <code>0.1012</code>).</td><td><span class="pill pill-ok">Confirmed Win (H2.3 &amp; P2.4)</span></td></tr>
          <tr><td><strong>Lightweight Laptop Model (2B-S)</strong><br/>48 Indian test sites (32 expansion-only)</td><td><code>ICC(ZeroAccount_Fine_32D)</code> lifted <code>2B-S</code> mean site F1 <code>0.3537 &rarr; 0.3798</code> (44/48 sites; 30/32 expansion-only; pooled <code>0.5216 &rarr; 0.6057</code>) in 3.7–13.1 KB self-contained bundles. Unprojected plugins already reach <code>0.3764</code> (87% of gain); incremental ICC (+0.0034, p_raw = 0.11394) remains uncertain.</td><td><span class="pill pill-ok">Confirmed Win (P6.3 p_holm = 0.00006)</span></td></tr>
          <tr><td><strong>Forest Canopy Height (GEDI RH100)</strong><br/>15 Indian test sites (5,224 10 m cells)</td><td><code>GeoPlugin_Fine_38D</code> raised mean within-site Spearman <code>rho</code> <code>0.2153 &rarr; 0.3270</code> across 15/15 sites (descriptive pooled R² <code>0.1268 &rarr; 0.3283</code>, RMSE <code>8.58 &rarr; 7.53 m</code>). Plugin-only matches <code>rho</code> (<code>0.3328</code>), while <code>2B-L</code> lowers RMSE.</td><td><span class="pill pill-ok">Confirmed Win (P2.3 p_holm = 0.00031)</span></td></tr>
          <tr><td><strong>Pan-India Surface Water (JRC 1984–2024)</strong><br/>48 Indian test sites</td><td>Within-tile ICC centring moved 31–34/48 sites positively (<code>p_raw = 0.0104–0.0136</code>), but missed 6-test Holm (<code>p_holm = 0.0522–0.0544</code>).</td><td><span class="pill pill-warn">Not Confirmed</span></td></tr>
          <tr><td><strong>Coarse Weather, FiLM &amp; Stale Crops</strong><br/>Provisional design guardrails</td><td>Uncentred coarse Class II layers hurt site F1 (<code>0.3188 &rarr; 0.1957</code>); 500-iter FiLM failed to converge on 6/6 fits; 2021–22 crop labels on 2026 radar (B=2 sites) degraded transfer (<code>0.1725 &rarr; 0.1461</code>).</td><td><span class="pill pill-no">Honest Negative / Guardrail</span></td></tr>
        </tbody>
      </table>
    `,
    t5Advisories: {
      soil: { cls: 'go', badge: 'CONFIRMED RETROSPECTIVE WIN (H2.3 & P2.4)', body: 'In our retrospective USCRN 5 cm benchmark (annual 2026 host/radar context + pre-overpass MERRA-2), zero-training NISAR_Stats_12D beats the 752,545-param neural encoder (0.1061 vs 0.1319 m³/m³ site RMSE, 11/12, H2.3 p_holm = 0.00391). Multi-sensor fusion lowers site RMSE from 0.1249 to 0.0893 m³/m³ (11/12, P2.4 p_holm = 0.00293; 0.0941 without modeled GWETTOP, exploratory p_raw = 0.00098; descriptive pooled 0.0870 vs NASA 200 m L3_SME2 0.11745 on n = 70 frames, 5/7 stations, exploratory p = 0.51562). Note past-only Met_Causal_8D alone reaches 0.1012 site RMSE (p_raw = 0.44482 vs full stack).' },
      monsoon: { cls: 'go', badge: 'CONFIRMED WIN ACROSS 48 INDIAN LANDSCAPES (P2.1 & P5.2)', body: 'Under controlled 0-S2 monsoon optical removal, ZeroAccount_AllWeather_22D (6.20 MiB mixed median across n = 103 tiles, zero keys) lifted mean site Macro-F1 from 0.1840 to 0.2687 across 45 of 48 test sites (pooled 0.2754 -> 0.3730, p_holm = 0.00006; 30/32 expansion-only sites; non-ALOS terrain+roads alone add +0.0527). On core 16 sites with 2026 NISAR (zero ALOS), P2.1 lifted 15/16 sites (0.1553 -> 0.2313, p_holm = 0.00037).' },
      wc2bs: { cls: 'go', badge: 'CONFIRMED WIN FOR LIGHTWEIGHT 2B-S MODEL (P4.1 & P6.3)', body: 'Attaching ICC-projected ZeroAccount_Fine_32D lifted 2B-S mean site Macro-F1 from 0.3537 to 0.3798 across 44 of 48 test sites (pooled 0.5216 -> 0.6057, P6.3 p_holm = 0.00006; 30/32 expansion-only) in 3.7–13.1 KB self-contained .safetensors bundles. Matched unprojected plugins already reach 0.3764 (+0.0227, 87% of the gain), while the incremental effect of within-tile ICC centring (+0.0034, p_raw = 0.11394) remains uncertain.' },
      canopy: { cls: 'go', badge: 'CONFIRMED WIN ON 15/15 FOREST SITES (P2.3)', body: 'Across 15 evaluable Indian test sites (5,224 10 m cell observations derived from GEDI L4A V3 footprints), GeoPlugin_Fine_38D raised mean within-site RH100 Spearman rho from 0.2153 to 0.3270 (15/15 sites, p_holm = 0.00031; descriptive pooled R² 0.1268 -> 0.3283, RMSE 8.58 -> 7.53 m). Plugin-only matches within-site rho (0.3328), while 2B-L lowers pooled RMSE.' },
      jrc: { cls: 'caution', badge: 'NOT CONFIRMED AFTER ICC PROJECTION (JRC 1984–2024)', body: 'Unprojected Landsat regional Kelvin channels (max ICC = 0.828 across 108 sites; 0.836 on 48 train sites) degraded JRC surface-water transfer. Within-tile ICC centring moved 31–34 of 48 sites positively (p_raw = 0.01044–0.01360), yet missed 6-test Holm (p_holm = 0.05220–0.05440) and is not confirmed.' },
      coarse: { cls: 'stop', badge: 'PROVISIONAL GUARDRAIL — AUDIT SITE ICC BEFORE ATTACHMENT', body: 'Uncentred coarse Class II layers (Met_Annual_10D, TROPOMI_NO2_6D, Elev_ASL_1D, ICC >= 0.78) lowered core WorldCover mean site F1 from 0.3188 to 0.1957 (pooled 0.4985 -> 0.4321). Site centring recovered 0.3079 (+0.1122, P3.1 p_holm = 0.01016, still below 2B-L alone).' },
      old_crop: { cls: 'stop', badge: 'NOT RECOMMENDED — STALE LABELS ON 2 TEST SITES', body: 'Pairing 2026 radar with 2021–2022 AgriFieldNet crop labels on B = 2 test sites degraded pooled transfer (0.1725 -> 0.1461 / 0.0314). Two test sites cannot isolate crop rotation from label age, alignment error, or regional shift; evaluate with same-season labels.' },
    },
    t5GoalOptions: {
      soil: '5 cm Topsoil Moisture (Retrospective Multi-Plugin Benchmark)',
      monsoon: 'Monsoon 0-S2 Cloud-Blackout Land Cover (Pan-India Confirmed)',
      wc2bs: 'Full-Year 10 m Land Cover on Lightweight 2B-S Laptop Model',
      canopy: '3D Forest Canopy Height (GEDI RH100 Within-Site Ranking)',
      jrc: 'Surface Water Regimes (JRC GSW v1.5, 1984–2024)',
      coarse: 'Uncentred Coarse Weather / Altitude Layers (Class II)',
      old_crop: 'Mapping 2026 Crops Using 2021-2022 Historical Labels (B = 2)',
    },
    t5StackOptions: {
      za_aw22: 'Monsoon All-Weather Pack: L-Band Radar + Slope + Roads (22 layers, 6.2 MiB/tile, no login)',
      za_fine32: 'Full Free Pack: Radar + Slope + Roads + Thermal Cooling (32 layers, 19.7 MiB/tile, no login)',
      nisar_fine38: 'Full 2026 NISAR Pack: 12 NISAR Radar Stats + Free Fine Layers (38 layers, 845 MiB/tile)',
    },
    t5PlannerVolLabel: 'Plugin Volume (Mixed Raster+HTTP)',
    t5PlannerVolNote: (km2) => `${km2} km² · excludes host TESSERA download`,
    t5PlannerCpuLabel: 'Plugin CPU & Stored Tile',
    t5PlannerCpuNote: 'Zero GPU · <1 ms linear readout',
    tips: {
      utmStack: 'Each 10 m × 10 m square on the ground carries 128 frozen TESSERA numbers. GeoPlugin aligns new radar, terrain, thermal, and road rasters onto the exact same 10 m integer UTM coordinates without retraining the AI model.',
      embedMorph: 'Every dot is a real 10 m pixel from 6 Indian landscapes. Dragging Plugin Blend Weight from 0% to 100% shows how adding radar, terrain, and road numbers separates land-cover classes that looked tangled under monsoon clouds.',
      siteIcc: 'Site ICC (Intraclass Correlation, 0 to 1) measures how much a channel varies BETWEEN distant regions vs INSIDE one local tile. High ICC (>= 0.50) warns of regional climate shortcuts; ChannelICCProjector removes each tile’s unlabeled average while keeping local physics untouched.',
      threeSat: 'Sunlight cameras (0.5–2.2 µm) cannot pass through clouds. Short 5.55 cm C-band radar penetrates clouds and reflects primarily off upper foliage. Long 24.2 cm L-band radar (NISAR/ALOS) passes through clouds and responds to canopy structure and near-surface moisture under suitable conditions.',
      villageGrid: 'One 200 m official soil-moisture pixel covers 4 hectares (~10 acres) as a single average. At 10 m resolution, that same square splits into 400 distinct farm-scale cells.',
      credMode: 'Zero-Account mode needs no login. Shared NASA Test mode routes bounded radar ranges via our proxy and shares summary manifests openly. Bring Your Own Keys keeps your personal tokens strictly in browser RAM and lets you keep results 100% private.',
      marimoLab: 'This interactive notebook runs real Python directly inside your browser using WebAssembly (Pyodide). Every cell runs automatically on load — and you can reveal and edit the Python code anytime with Ctrl+. (or ⌘+.).',
      letterPrivacy: 'You can add your name publicly to the signatory wall, or uncheck the public box to be counted privately in the total signature count only.',
      planner: 'Estimate download size, local CPU runtime, and offline smartphone storage for any district or watershed area before fetching a single file.',
    },
    tourSteps: [
      {
        id: 'top-tabs',
        tab: 'physics',
        selector: '.primary-tabs-bar',
        title: 'Five Clear Sections Always at the Top',
        body: 'Navigate cleanly across all 5 sections anytime from this sticky top bar. Tab 1 doubles as the Home overview and interactive satellite physics showcase.',
      },
      {
        id: 'lang-help',
        tab: 'physics',
        selector: '.top-utility-actions',
        title: 'Switch Languages (EN / हिन्दी) & Reopen Help Anytime',
        body: 'Switch between English and Hindi instantly — including inside the interactive Marimo tutorial! Click ? Help whenever you want quick guidance or to replay this tour.',
      },
      {
        id: 'home-3d',
        tab: 'physics',
        selector: '#card-3d-stack',
        title: '1. Interactive 3D Stack & Satellite Physics',
        body: 'Drag the 3D stack to orbit, slide layers apart, and compare how optical cameras, 5.55 cm radar, and 24.2 cm NISAR L-band radar respond to monsoon clouds and wet soil.',
      },
      {
        id: 'workbench',
        tab: 'workbench',
        selector: '#card-wb-stream',
        title: '2. Region Explorer & Local Browser Workbench',
        body: 'Pick any Indian landscape or enter your own coordinates. Everything processes locally on your own CPU — export WGS84 preview Float32 GeoTIFFs for QGIS, Python-validated .geoplugin.json manifests, or 3.7–13.1 KB .safetensors readout bundles.',
      },
      {
        id: 'tutorial',
        tab: 'marimo',
        selector: '#card-marimo',
        title: '3. 6-Step Interactive Tutorial & Live Marimo Lab',
        body: 'Walk through 6 guided lessons with looping animations and quick intuition checks. Every cell runs automatically in your browser, and you can open and edit the Python code live anytime.',
      },
      {
        id: 'letter',
        tab: 'letter',
        selector: '#card-letter-text',
        title: '4. Open Letter to NASA & ISRO',
        body: 'Read and sign our community request asking NASA ASF and ISRO NRSC Bhoonidhi to publish ready-to-use 10 m seasonal NISAR maps so district offices and communities can open them in seconds.',
      },
      {
        id: 'study',
        tab: 'study',
        selector: '#card-scorecard',
        title: '5. Verified 120-Site Study, Hardware Planner & Media Kit',
        body: 'Review every confirmed gain and honest limit across 36 locked tests, size downloads for your district or phone, and download all 13 GIFs & 300-DPI diagrams with ready-to-paste captions.',
      },
    ],
  },
  hi: {
    brandTitle: 'GeoPlugin और NISAR-TESSERA',
    brandBadge: 'EarthArXiv 10.31223/X5FV7Q · 120 क्षेत्र',
    copyLinkBtn: 'लिंक कॉपी करें',
    linkCopiedBtn: 'लिंक कॉपी हुआ!',
    helpBtn: 'मदद',
    tab1: '1. 3D परतें और विज्ञान',
    tab1HomeTag: 'होम',
    tab2: '2. क्षेत्र एक्सप्लोरर और लोकल वर्कबेंच',
    tab3: '3. चरण-दर-चरण ट्यूटोरियल और Marimo लैब',
    tab4: '4. NASA और ISRO को खुला पत्र',
    tab5: '5. 120-क्षेत्र अध्ययन, प्लानर और मीडिया',
    helpMenuTitle: 'मदद और त्वरित मार्गदर्शिका',
    startTourBtn: '1-मिनट का त्वरित टूर शुरू करें',
    helpMenuTabsHeading: 'सीधे किसी भी भाग पर जाएँ',
    helpMenuTipsHeading: 'उपयोगी जानकारी',
    helpTip1: '100% लोकल गोपनीयता: हर मैप गणना, फ़िल्टर और Python कोड सीधे आपके अपने कंप्यूटर या ब्राउज़र CPU पर चलता है — हमारे सर्वर पर कुछ अपलोड नहीं होता।',
    helpTip2: 'किसी भी 3D चित्र को माउस से घुमाकर देखें; टैब 2 के नक्शे पर किसी भी पिक्सेल पर डबल-क्लिक करके समान क्षेत्र तुरंत खोजें।',
    helpTip3: 'टैब 3 (Marimo लैब) खुलते ही अपने-आप चलता है। Python कोड देखने या बदलने के लिए कभी भी Ctrl+. (या ⌘+.) दबाएँ।',
    firstVisitMsg: 'GeoPlugin और NISAR-TESSERA एक्सप्लोरर में आपका स्वागत है। हर हिस्से को आसानी से समझने के लिए 1 मिनट का त्वरित टूर देखें।',
    firstVisitStart: 'त्वरित टूर शुरू करें',
    firstVisitDismiss: 'बंद करें',
    tourBack: 'पीछे',
    tourNext: 'आगे',
    tourFinish: 'टूर पूरा करें',
    tourSkip: 'बंद करें',
    tourStepOf: (cur, total) => `चरण ${cur} / ${total}`,
    homeEyebrow: 'ओपन साइंटिफिक साथी · EarthArXiv 10.31223/X5FV7Q व 10.31223/X51N89 · Zenodo 48-साइट डेटा · AGPL-3.0-or-later',
    homeTitle: 'बादलों के पार गीली मिट्टी, मानसून खेती और जंगल को 10 मीटर पर देखें — बिना बड़े AI मॉडल को दोबारा ट्रेन किए',
    homeSubtitle:
      'एक सामान्य लैपटॉप या वेब ब्राउज़र पर ही मुफ़्त रडार, ज़मीन की ढलान, सतह की ठंडक और OpenStreetMap सड़क डेटा को स्थिर 10 m TESSERA v2.0 सैटेलाइट मानचित्रों के साथ जोड़ें। नीचे 3D विज्ञान देखें, अपने ज़िले या गाँव का डेटा सीधे ब्राउज़र में जाँचें, 6-चरणीय ट्यूटोरियल सीखें, या NASA और ISRO को खुले पत्र पर हस्ताक्षर करें।',
    homeQuickStartHeading: 'कहाँ से शुरू करें',
    qs1Title: '3D सैटेलाइट विज्ञान देखें',
    qs1Desc: 'इसी होम पेज पर समझें कि 24.2 cm NISAR L-बैंड रडार बादलों के पार जाकर वनस्पति संरचना और सतही नमी के प्रति कैसे संवेदनशील है।',
    qs2Title: 'अपने गाँव या ज़िले का परीक्षण करें',
    qs2Desc: 'अपने CPU पर मुफ़्त ढलान, सड़क और बारिश डेटा डाउनलोड करें और QGIS के लिए प्रीव्यू GeoTIFF, .geoplugin.json व .safetensors रीडआउट सहेजें।',
    qs3Title: '6-चरणीय इंटरैक्टिव ट्यूटोरियल',
    qs3Desc: 'एनिमेशन, छोटे अभ्यास प्रश्नों और अपने-आप चलने वाले Python लैब के साथ पूरा 120-क्षेत्र अध्ययन समझें।',
    qs4Title: 'NASA और ISRO को खुला पत्र',
    qs4Desc: 'तैयार 10 m मौसमी NISAR मैप जारी करने के सामुदायिक अनुरोध को पढ़ें और समर्थन दें।',
    btnReadPreprint: 'मुख्य शोध पत्र (10.31223/X5FV7Q)',
    btnReadAtbd: 'NISAR ATBD शोध पत्र (10.31223/X51N89)',
    btnNisarSdk: 'NISAR SDK (GitHub)',
    btnZenodoData: '48-क्षेत्र डेटा (Zenodo)',
    btnTakeTour: 'त्वरित टूर देखें',
    glossaryBtn: 'मुख्य शब्दावली',
    glossaryTitle: 'मुख्य शब्द और अवधारणाएँ',
    glossarySubtitle: 'इस एक्सप्लोरर में उपयोग होने वाले हर उपग्रह, स्कोर और परत नाम का एक-पंक्ति में स्पष्ट अर्थ।',
    glossaryClose: 'बंद करें',
    glossaryItems: [
      {
        term: 'TESSERA v2.0 (स्थिर 10 m आधार मानचित्र)',
        body: 'एक खुला वैश्विक उपग्रह मानचित्र जो पूरे वर्ष के Sentinel-1 और Sentinel-2 डेटा को ज़मीन के हर 10 m × 10 m वर्ग के लिए 128 अंकों में सहेजता है। हम इसके 2B-S (71.1 लाख पैरामीटर) और 2B-L (4.38 करोड़ पैरामीटर) स्टूडेंट मॉडल को 100% स्थिर रखते हैं।',
      },
      {
        term: 'NASA-ISRO NISAR और 24.2 cm L-बैंड रडार',
        body: 'जुलाई 2025 में प्रक्षेपित (यहाँ 2026 के अवलोकन परीक्षित) निःशुल्क उपग्रह, जिसकी 24.2 cm तरंगें बादलों के पार जाती हैं और उपयुक्त स्थितियों में वनस्पति संरचना, खड़े पानी व सतही मिट्टी-नमी के प्रति संवेदनशील हैं।',
      },
      {
        term: 'GeoPlugin (टाइल-बाउंड्री भौतिक परत)',
        body: 'मुफ़्त रडार, 30 m ढलान, 210 m स्थानीय ठंडक या OpenStreetMap सड़क परत को ठीक उसी 10 m UTM ग्रिड पर स्थिर TESSERA के साथ जोड़ना — बिना किसी AI मॉडल को दोबारा ट्रेन किए।',
      },
      {
        term: 'Site ICC और क्षेत्रीय शॉर्टकट जाँच (ChannelICCProjector)',
        body: 'Site ICC (0 से 1) जाँचता है कि कोई अंक स्थानीय ज़मीन को बता रहा है या दूर के राज्य की जलवायु को। ICC ≥ 0.50 होने पर हर टाइल का औसत घटा दिया जाता है ताकि मॉडल क्षेत्रीय शॉर्टकट न रटे।',
      },
      {
        term: 'NISAR_Stats_12D (12 सरल रडार भौतिक सूत्र)',
        body: 'हर 12 दिन के रडार पास से बने 12 गणितीय सारांश (औसत, मौसमी बदलाव, वनस्पति अनुपात, ढलान सुधार और स्थिरता)। 12 में से 11 मिट्टी-नमी स्टेशनों पर ये 12 अंक 7.52 लाख-पैरामीटर न्यूरल नेटवर्क से बेहतर रहे।',
      },
      {
        term: '10 m पूर्णांक UTM ग्रिड संरेखण',
        body: 'हर नई परत को सटीक 10 मीटर के पूर्णांक मानचित्र निर्देशांकों पर मिलाया जाता है ताकि खेत की मेड़, तालाब और सड़कें उपग्रहों के बीच खिसकें नहीं।',
      },
      {
        term: 'सटीकता स्कोर (Macro-F1, RMSE, Rank rho)',
        body: 'Macro-F1 (0–1, अधिक बेहतर) सभी भूमि वर्गों की संतुलित सटीकता दिखाता है। RMSE (कम बेहतर) m³/m³ में मिट्टी-नमी त्रुटि है। Spearman rho (अधिक बेहतर) हर वन क्षेत्र में ऊँचे व छोटे पेड़ों की सही रैंकिंग जाँचता है।',
      },
      {
        term: 'छोटी .safetensors रीडआउट वज़न फ़ाइल (3.7–13.1 KB)',
        body: 'ब्राउज़र या लैपटॉप पर कम्पाइल किए गए डाउनस्ट्रीम रैखिक रीडआउट के वज़न (सभी 8 रीडआउट में 3.7–13.1 KB; P6.3 के लिए 13.1 KB), जिनमें परत क्रम व टाइल-केंद्रण नियम शामिल हैं और जो ऑफ़लाइन फ़ोन पर 1 मिलीसेकंड से कम में चलते हैं।',
      },
    ],
    story60Heading: '60 सेकंड में पूरा शोध — समस्या, तरीका और 120 क्षेत्रों के सत्यापित परिणाम',
    story60Cards: [
      {
        badge: '1 · समस्या',
        title: 'मानसून बादल कैमरों को रोकते हैं — और AI दोबारा ट्रेन करने को सुपरकंप्यूटर चाहिए',
        body: 'जून से अक्टूबर तक घने बादल साधारण उपग्रह कैमरों को सफ़ेद कर देते हैं। वहीं जब भी NASA-ISRO NISAR जैसा नया रडार उपग्रह डेटा देता है, बड़े वैश्विक अर्थ फ़ाउंडेशन मॉडल (TESSERA) को फिर से ट्रेन करने के लिए बड़े GPU क्लस्टर लगते हैं जो ज़िला कार्यालयों या क्षेत्रीय विश्वविद्यालयों के पास नहीं होते।',
      },
      {
        badge: '2 · हमारा तरीका (GeoPlugin)',
        title: 'स्थिर 10 m मानचित्र के साथ मुफ़्त भौतिक परतें जोड़ें',
        body: 'TESSERA को 100% स्थिर रखें। उसी सटीक 10 m पूर्णांक UTM ग्रिड पर मुफ़्त 24.2 cm रडार, 30 m ढलान व जल-जमाव, 210 m स्थानीय ठंडक और OpenStreetMap सड़क परतें जोड़ें, क्षेत्रीय जलवायु शॉर्टकट (Site ICC) जाँचें, और सामान्य लैपटॉप CPU पर 3.7–13.1 KB का रैखिक रीडआउट बनाएँ।',
      },
      {
        badge: '3 · 120 क्षेत्रों के प्रमाण',
        title: '36 लॉक परीक्षणों में पुष्ट परिणाम — और ईमानदार सीमाएँ',
        body: 'मानसून अवरोध: 6.20 MiB मिश्रित माध्यिका डेटा (n = 103) से 48 में से 45 भारतीय क्षेत्रों में सुधार। 5 cm मिट्टी नमी: 12 सरल रडार सूत्र 11/12 USCRN स्टेशनों पर 7.52 लाख-पैरामीटर न्यूरल मॉडल से जीते, और 10 m ग्रिड हर 200 m वर्ग को 400 खानों में बाँटता है (n = 70 पर पूल्ड त्रुटि 0.0870 बनाम 0.11745)। जंगल ऊँचाई: 15/15 क्षेत्रों में जीत। सभी सीमाएँ पारदर्शी रूप से प्रकाशित हैं।',
      },
    ],
    t1PrivacyBadge: '100% ब्राउज़र CPU और WASM',
    t1RegimeOptions: {
      monsoon: 'मानसून बादल अवरोध — बिना धूप कैमरा (+22 ऑल-वेदर परतें)',
      wc: 'पूर्ण-वर्ष भूमि मानचित्रण — हल्का 2B-S मॉडल (+32 मुफ़्त परतें)',
      jrc: 'सतही जल चक्र (JRC 1984–2024)',
    },
    t1StreamOptions: {
      all: 'सभी जोड़ी गई भौतिक और सड़क परतें',
      alos: 'L-बैंड रडार मानचित्र — ALOS (6 परतें)',
      terrain: '30 m ढलान और जल-जमाव — DEM (8 परतें)',
      traffic: 'OpenStreetMap सड़कें और रेल मार्ग (8 परतें)',
      thermal: 'Landsat तापमान और स्थानीय ठंडक (10 परतें)',
    },
    t1ColorOptions: {
      label: 'वास्तविक भूमि-आवरण वर्ग',
      channel: 'चुनी गई भौतिक परत का मान (हीटमैप)',
    },
    t1AllSitesOpt: 'सभी 6 सत्यापित भारतीय क्षेत्र (360 पिक्सेल)',
    roleLabel: 'अपने कार्यक्षेत्र के अनुसार देखें:',
    roleAll: 'सभी उपयोगकर्ता',
    roleFarmer: 'खेती और ग्रामीण जल प्रबंधन',
    roleGis: 'GIS और जल संसाधन इंजीनियर',
    roleResearch: 'पृथ्वी विज्ञान और मशीन लर्निंग',
    roleMessages: {
      all: 'नीचे 3D मल्टी-सेंसर परतें और सैटेलाइट विज्ञान देखें, टैब 2 में अपने क्षेत्र का डेटा लोकल प्रोसेस करें, टैब 3 में 6-चरणीय इंटरैक्टिव ट्यूटोरियल सीखें, या टैब 4 में NASA और ISRO के खुले पत्र पर हस्ताक्षर करें।',
      farmer: 'किसान समूह (FPO), पंचायत और ज़िला कृषि/जल टीमों के लिए: मानसून के चार महीनों में घने बादल साधारण सैटेलाइट कैमरों को रोक देते हैं। हमारे 120-क्षेत्र परीक्षण में मुफ़्त ऑल-वेदर रडार, ढलान और सड़कों (औसत 6.20 MiB प्रति 11 km खंड) को 10 m TESSERA के साथ जोड़ने पर 48 में से 45 भारतीय क्षेत्रों में मानसून मैपिंग बेहतर हुई और यह ऑफ़लाइन फ़ोन पर 1 मिलीसेकंड से कम में चलता है।',
      gis: 'GIS और जल संसाधन इंजीनियरों के लिए: टैब 2 में Copernicus DEM, OpenStreetMap सड़कें, NASA POWER और स्थानीय NASA रडार परीक्षण बेसलाइन चलाएँ, 16-फ़ील्ड .geoplugin.json व 10 m UTM ग्रिड जाँचें, और QGIS के लिए WGS84 प्रीव्यू Float32 GeoTIFF तथा 3.7–13.1 KB .safetensors रीडआउट वज़न डाउनलोड करें।',
      research: 'भू-पर्यवेक्षण और ML शोधकर्ताओं के लिए: सभी 36 लॉक प्राथमिक परीक्षण देखें — 10 पुष्ट मल्टी-सेंसर Holm जीत (0 मल्टी-सेंसर नुकसान), सीखे हुए साइडकार की 1 पुष्ट H2 हार और 25 अपुष्ट (0.0-diff CPU रिप्ले), टैब 3 में ChannelICCProjector की तुलना लाइव करें, और सभी ईमानदार सीमाओं की समीक्षा करें।',
    },
    t1StackTitle: '3D टाइल-बाउंड्री प्लगइन स्टैक (घुमाने के लिए ड्रैग करें)',
    t1StackLead: 'देखें कि कैसे रडार, ढलान, तापमान और सड़क की परतें स्थिर 10 m TESSERA v2.0 ग्रिड के ठीक बगल में जुड़ती हैं — बिना AI मॉडल के किसी भी वज़न को बदले।',
    t1LayerSep: 'परतों का फैलाव (10 m ग्रिड पर जोड़ने के लिए बाएँ खिसकाएँ)',
    t1EmbedTitle: '3D एम्बेडिंग रूपांतरण और जोड़े गए अंकों का फ़िल्टर',
    t1EmbedLead: 'भारत के 6 सत्यापित क्षेत्रों के वास्तविक 10 m पिक्सेल। परिदृश्य, क्षेत्र और किसी भी भौतिक अंक को फ़िल्टर करके देखें कि 3D स्थान में भूमि-श्रेणियाँ कैसे अलग होती हैं।',
    t1RegimeLabel: 'अध्ययन परिदृश्य',
    t1SiteLabel: 'क्षेत्र फ़िल्टर',
    t1BlendLabel: 'प्लगइन प्रभाव अनुपात',
    t1StreamLabel: 'जोड़ा गया डेटा स्रोत',
    t1ChannelLabel: 'भौतिक अंक चुनें',
    t1ColorLabel: '3D मानचित्र रंग आधार',
    t1PctLabel: 'प्रतिशत सीमा चुनें',
    t1AnimateBtn: '0% → 100% पृथक्करण एनिमेट करें',
    t1JumpMarimoBtn: 'यही फ़िल्टर Marimo लैब में खोलें →',
    t1ThreeSatTitle: 'एक के बजाय तीन उपग्रह मिलकर बेहतर क्यों काम करते हैं',
    t1ThreeSatLead: 'मानसून के बादल, फ़सल की सघनता और ऊपरी 5 cm मिट्टी की नमी बदलकर देखें कि सूर्य-प्रकाश कैमरा (Sentinel-2), 5.55 cm रडार (Sentinel-1) और 24.2 cm L-बैंड रडार (NASA-ISRO NISAR) में क्या अंतर है।',
    t1CloudLabel: 'मानसून बादल आवरण',
    t1CanopyLabel: 'फ़सल / जंगल की सघनता',
    t1MoistureLabel: 'ऊपरी 5 cm मिट्टी की नमी',
    t1VillageTitle: '400× सूक्ष्म 10 m पिक्सेल ग्रिड और कम पूल्ड नमी त्रुटि',
    t1VillageLead: 'आधिकारिक 200 m NASA L3_SME2 मानचित्र 4 हेक्टेयर (~10 एकड़) को 1 औसत मान में मिलाता है, जबकि 10 m ग्रिड में उसी वर्ग के भीतर 400 अलग खाने होते हैं। हमारे पूर्वव्यापी USCRN 5 cm परीक्षण में समान गुणवत्ता फ़्रेमों (n = 70) पर पूल्ड त्रुटि 0.11745 से 0.0870 m³/m³ रही (स्टेशन-स्तरीय 5/7, अन्वेषी p = 0.51562)।',
    t1Btn200m: 'आधिकारिक 200 m पिक्सेल (1 मान)',
    t1Btn10m: '10 m TESSERA + GeoPlugin (400 मान)',
    t1RainShiftLabel: 'मानसून वर्षा बदलाव',
    t1TimelineTitle: '12-दिवसीय पुनरावृत्ति से जुताई, बाढ़ और कटाई की पहचान',
    t1TimelineLead: 'NISAR हर 12 दिन में ऊपर से गुज़रता है। खेत में बदलाव का दिन खिसकाकर देखें कि रडार परावर्तन (GCOV) और 12-दिन की ज़मीनी स्थिरता (GUNW coherence) कैसे सटीक भौतिक अंक बनते हैं।',
    t1EventDayLabel: 'जुताई / बाढ़ / कटाई का दिन',
    t1StreamsTitle: 'सभी 8 सार्वजनिक डेटा स्रोत और 12 NISAR_Stats_12D अंक',
    t1StreamsLead: 'किसी भी डेटा स्रोत या नीचे दिए गए 12 NISAR सूत्रों पर क्लिक करें और 108 भारतीय क्षेत्रों में उसका मापा गया ICC, डाउनलोड आकार और उपयोग नियम देखें।',
    t1Nisar12Title: 'NISAR_Stats_12D के भीतर (12 में से 11 USCRN स्टेशनों पर 7.52 लाख पैरामीटर वाले न्यूरल मॉडल से बेहतर)',
    t2Title: 'पृथ्वी का कोई भी क्षेत्र अपने कंप्यूटर पर डाउनलोड और प्रोसेस करें (100% लोकल)',
    t2Lead: 'हर रास्टर रूपांतरण, 10 m UTM संरेखण, सीमा ऑडिट, ChannelICCProjector, K-means क्लस्टरिंग और समानता खोज सीधे आपके ब्राउज़र में चलती है। नीचे क्षेत्र और डेटा पहुँच मोड चुनें।',
    t2RegNameLabel: 'क्षेत्र का नाम',
    t2ContribLabel: 'योगदानकर्ता / संस्था (वैकल्पिक)',
    t2ContribPlaceholder: 'जैसे: ज़िला जल कार्यालय / छात्र / FPO',
    t2CredModeLabel: 'डेटा पहुँच और क्रेडेंशियल मोड',
    t2ApiBaseLabel: 'सहयोगी API पता (D1 कैटलॉग और NASA प्रॉक्सी के लिए)',
    t2CredZero: 'बिना खाते के सार्वजनिक डेटा (कोई कुंजी नहीं: DEM, OSM, NASA POWER)',
    t2CredShared: 'प्लेटफ़ॉर्म साझा NASA परीक्षण कुंजी (सारांश खुला साझा होगा)',
    t2CredByok: 'अपनी स्वयं की कुंजी उपयोग करें (NASA Earthdata / GEE / STAC)',
    t2OptOutHtml: '<strong>मेरा विश्लेषण 100% निजी रखें</strong> (मेरे परिणाम प्लेटफ़ॉर्म पर सहेजे या साझा न हों — केवल अपनी कुंजी या बिना-खाते लोकल मोड में उपलब्ध)।',
    t2AckSharedHtml: 'मैं समझता/समझती हूँ कि प्लेटफ़ॉर्म की साझा NASA परीक्षण कुंजी उपयोग करने पर प्रोसेसिंग मेरे कंप्यूटर पर लोकल चलती है और सारांश टाइल व <code>.geoplugin.json</code> सार्वजनिक प्लेटफ़ॉर्म तथा <code>amitportal/geoplugin-explorer</code> में जुड़ते हैं।',
    t2BtnStream: 'क्षेत्र का डेटा लोकल डाउनलोड और प्रोसेस करें',
    t2Btn6Site: 'वास्तविक 6-क्षेत्र TESSERA बनाम +GeoPlugin चलाएँ और .safetensors बनाएँ',
    t2BtnUscrn: 'वास्तविक 164-ओवरपास USCRN मिट्टी-नमी बेंचमार्क चलाएँ',
    t2BtnVillage: '1-क्लिक 24×24 गाँव ग्रिड डेमो',
    t2StatusReady: 'तैयार है। लोकल डेटा डाउनलोड करने के लिए ऊपर कोई भी क्षेत्र चुनें, या एक क्लिक में सत्यापित अध्ययन बेंचमार्क चलाएँ।',
    t2UploadTitle: 'या अपनी लोकल सैटेलाइट फ़ाइलें लोड करें (100% ऑफ़लाइन)',
    t2BtnUpload: 'फ़ीचर गणना करें और लोकल मॉडल चलाएँ',
    t2CatalogTitle: 'सामुदायिक योगदान क्षेत्रों का कैटलॉग',
    t2CatalogLead: 'बड़ी GeoTIFF (.tif), .safetensors, CSV और GeoJSON फ़ाइलें आपके डिवाइस पर ही रहती हैं। साझा किए गए < 1.5 MB .geoplugin.json सारांश Cloudflare D1 में सहेजे जाते हैं, और सत्यापित मल्टी-साइट डेटासेट Zenodo पर संग्रहीत हैं।',
    t2BtnRefreshCatalog: 'कैटलॉग ताज़ा करें',
    t2MapSimTitle: 'इंटरैक्टिव मानचित्र — किसी भी स्थान पर क्लिक करें और उसका विवरण व समान क्षेत्र देखें',
    t2AuditTitle: 'सीमा ऑडिट, स्ट्रीम लॉग और नमूना पंक्तियाँ',
    t2ResultsTitle: 'परिणाम',
    t2BtnDlTif: 'प्रीव्यू Float32 GeoTIFF डाउनलोड करें (.tif, WGS84)',
    t2BtnDlManifest: '.geoplugin.json मैनिफ़ेस्ट डाउनलोड करें',
    t2BtnDlSafetensors: 'कम्पाइल किए गए वज़न डाउनलोड करें (.safetensors)',
    t2BtnDlCsv: 'फ़ीचर और पूर्वानुमान डाउनलोड करें (.csv)',
    t2BtnDlGeojson: 'GeoJSON डाउनलोड करें (.geojson)',
    t2BtnKmeans: 'ऑटो-क्लस्टर (Seeded K-Means)',
    t2PreviewSimilarity: 'समान क्षेत्र खोज मानचित्र (किसी भी स्थान पर क्लिक करें)',
    t2PreviewKmeans: '4 स्वचालित भूमि-प्रकार क्षेत्र (K-Means क्लस्टर)',
    t2PreviewPred: 'अनुमानित भूमि-आवरण मानचित्र (लोकल रैखिक मॉडल)',
    t2PreviewScatterReg: 'वास्तविक ज़मीनी सेंसर बनाम लोकल मॉडल अनुमान',
    t2PreviewScatterFeat: 'भौतिक परतों की तुलना चार्ट',
    t2TapHint: 'नक्शे पर किसी भी जगह क्लिक या टैप करें — वहाँ की ज़मीनी स्थिति और सभी मिलते-जुलते क्षेत्र तुरंत दिखेंगे।',
    t2BasemapSat: 'सैटेलाइट फ़ोटो',
    t2BasemapStreets: 'सड़कें और गाँव',
    t2BasemapNone: 'केवल डेटा',
    t2OpacityLabel: 'परत पारदर्शिता',
    t2SpotPromptTitle: 'ऊपर नक्शे पर किसी भी खेत, नदी, सड़क या जंगल पर क्लिक / टैप करें',
    t2SpotPromptBody: 'तुरंत जानें कि उस जगह की ज़मीन कैसी है (गीली मिट्टी, फ़सल, जंगल, ढलान या बस्ती), इस पूरे खंड का कितना क्षेत्रफल उससे मेल खाता है, और असली तस्वीर देखने के लिए ठीक वही स्थान Google Maps सैटेलाइट पर खोलें।',
    t2SimLegend: 'लाल निशान = चुना गया स्थान · गहरा हरा-नीला = सटीक समान क्षेत्र (≥70%) · हल्का हरा = आंशिक मिलान (35–70%) · पारदर्शी = अलग प्रकार की ज़मीन।',
    t2KmeansLegend: 'आपके कंप्यूटर CPU पर स्वचालित रूप से बने 4 भूमि-प्रकार क्षेत्र (K-Means)। किसी भी स्थान का विवरण देखने के लिए उस पर क्लिक करें।',
    t3Title: 'चरण-दर-चरण इंटरैक्टिव ट्यूटोरियल और Marimo एम्बेडिंग लैब (Pyodide WASM)',
    t3Lead: 'Marimo और WebAssembly से निर्मित — खुलते ही अपने-आप चलता है (कोई प्ले बटन दबाने की ज़रूरत नहीं)। एनिमेशन और छोटे अभ्यास प्रश्नों के साथ 6 चरणों में पूरा शोध समझें, या TESSERA v2.0 में जोड़े गए भौतिक व सड़क अंकों को लाइव फ़िल्टर करें।',
    t3CopyScenarioBtn: 'पाठ / परिदृश्य लिंक कॉपी करें',
    t3FullscreenBtn: 'फ़ुलस्क्रीन WASM खोलें ↗',
    t3CopyUvBtn: 'लोकल uv run marimo कॉपी करें',
    t3BannerHtml: '<strong>आपके ब्राउज़र CPU पर अपने-आप चलता है</strong> — साफ़ इंटरैक्टिव अनुभव के लिए कोड डिफ़ॉल्ट रूप से छिपा है। कभी भी <strong>Python कोड देखें और संपादित करें</strong> बटन या <code>Ctrl+.</code> / <code>&#8984;+.</code> दबाकर हर सेल देख सकते हैं, सूत्र बदल सकते हैं और बदलाव अपने-आप दोबारा चलते हुए देख सकते हैं।',
    t3ShowCodeBtn: 'Python कोड देखें और संपादित करें',
    t3HideCodeBtn: 'Python कोड छिपाएँ (ऐप दृश्य)',
    t3TutorialStripLabel: 'इंटरैक्टिव ट्यूटोरियल:',
    t3ScenarioStripLabel: 'सीधा परिदृश्य:',
    t3BootMsg: 'ब्राउज़र में WebAssembly Python लोड हो रहा है — तैयार होते ही सभी सेल अपने-आप चल जाएँगे (पहली बार लगभग 5–8 सेकंड, 100% लोकल CPU)।',
    t3LessonPills: {
      '1': 'चरण 1: तीन आँखें और मानसून',
      '2': 'चरण 2: स्थिर मानचित्र + प्लगइन',
      '3': 'चरण 3: क्षेत्रीय शॉर्टकट (ICC)',
      '4': 'चरण 4: 12 सूत्र बनाम 752k मॉडल',
      '5': 'चरण 5: 3D जंगल और ईमानदार सीमाएँ',
      '6': 'चरण 6: लाइव Python और मीडिया किट',
    },
    t4Title: 'NASA (ASF DAAC) और ISRO (NRSC Bhoonidhi) को खुला पत्र',
    t4Lead: 'एक रचनात्मक, प्रमाण-आधारित सामुदायिक अनुरोध ताकि खुला 2026 NISAR और उपग्रह डेटा ज़िला जल कार्यालयों, किसान समूहों और क्षेत्रीय प्रयोगशालाओं के लिए सीधे 10 m पर उपयोगी बन सके।',
    t4LetterBodyHtml: (sdkUrl, zenodoUrl, zenodoDoi, canonicalUrl, atbdUrl, atbdDoi) => `
      <p><strong>सेवा में:</strong> नेतृत्व एवं डेटा वितरण टीम, NASA Earth Science Division / Alaska Satellite Facility (ASF DAAC) तथा ISRO Earth Observation Applications / National Remote Sensing Centre (NRSC Bhoonidhi)</p>
      <p><strong>विषय:</strong> मौसमी 10-मीटर सारांश COG और खुले टाइल-बाउंड्री मैनिफ़ेस्ट के माध्यम से 2026 NISAR L-बैंड रडार डेटा को तुरंत उपयोगी बनाना</p>
      <p>आदरणीय NASA और ISRO टीम,</p>
      <p>वैश्विक 2026 NISAR L-बैंड रडार डेटा को निःशुल्क और खुला उपलब्ध कराना जन-विज्ञान की बहुत बड़ी सेवा है। परंतु 108 भारतीय क्षेत्रों और 12 NOAA USCRN मिट्टी-नमी स्टेशनों (कुल 120 क्षेत्र, 36 लॉक प्राथमिक परीक्षण, 0.0-diff CPU रिप्ले) के हमारे अध्ययन में एक स्पष्ट व्यावहारिक अंतर सामने आया: डेटा तकनीकी रूप से मुफ़्त है, लेकिन बिना डेटा-सेंटर GPU वाले राज्य जल कार्यालयों, किसान उत्पादक संगठनों (FPO), वन विभागों और क्षेत्रीय विश्वविद्यालयों के लिए उसका सीधा उपयोग अभी कठिन है।</p>
      <p>आज केवल एक 11 km खंड के लिए एक मौसम का L-बैंड बैकस्कैटर और 12–36 दिन की कोहेरेंस निकालने हेतु 30 से 50 GB कच्चे HDF5 स्वाथ या जटिल बाइट-रेंज पार्सर की ज़रूरत पड़ती है (हमारे 16 मापे गए भारतीय टाइलों में माध्यिका कुल नेटवर्क उपयोग 828.93 MiB और 425.22 CPU सेकंड)। वहीं हमारे अध्ययन ने दिखाया कि बारह सरल गणितीय सारांश (<code>NISAR_Stats_12D</code>) 12 में से 11 वास्तविक 5 cm USCRN मिट्टी-नमी स्टेशनों पर 7,52,545-पैरामीटर वाले न्यूरल एनकोडर से बेहतर रहे (औसत स्टेशन RMSE 0.1061 बनाम 0.1319 m&sup3;/m&sup3;, Holm p = 0.00391), और स्थिर 10 m <code>TESSERA v2.0</code>, ढलान तथा पूर्व-मौसम डेटा के साथ त्रुटि 0.1249 से घटकर 0.0893 m&sup3;/m&sup3; हो गई (Holm p = 0.00293; मॉडल <code>GWETTOP</code> के बिना 0.0941, अन्वेषी p_raw = 0.00098; समान गुणवत्ता फ़्रेम n = 70 पर आधिकारिक 200 m <code>L3_SME2</code> के 0.11745 की तुलना में 0.0870 पूल्ड RMSE, 5/7 स्टेशन, अन्वेषी p = 0.51562)। हमारा ओपन-सोर्स Python SDK (<a href="${sdkUrl}" target="_blank" rel="noopener">nisar-tessera-sdk</a>, AGPL-3.0-or-later) सहयोगी ATBD में दर्ज एक लाइव 2026 F16 पास को 46.56 MiB में स्ट्रीम करके 19.03 MiB का तैयार 12-बैंड Float32 COG और <code>.geoplugin.json</code> मैनिफ़ेस्ट बनाता है। सभी 48 प्रोसेस्ड बेंचमार्क क्षेत्र <a href="${zenodoUrl}" target="_blank" rel="noopener">Zenodo (${zenodoDoi})</a> पर उपलब्ध हैं, और सहयोगी ATBD तथा Level-3 मौसमी COG शोध पत्र <a href="${atbdUrl}" target="_blank" rel="noopener">EarthArXiv (${atbdDoi})</a> पर प्रकाशित है।</p>
      <h3>तीन ठोस और कम लागत वाले सार्वजनिक डेटा प्रकाशन जिनका हम विनम्र अनुरोध करते हैं</h3>
      <p><strong>1. मानक Level-3 मौसमी और वार्षिक 10 m <code>NISAR_Stats_12D</code> Cloud-Optimized GeoTIFF (COG):</strong> त्रैमासिक, मानसून (1 जून – 15 अक्टूबर) और वार्षिक 12-बैंड 10 m COG पूर्णांक 10 m UTM ग्रिड पर (~15–20 MB प्रति 0.1&deg; टाइल) प्रकाशित किए जाएँ, जिन्हें कोई भी ज़िला इंजीनियर या छात्र QGIS, ब्राउज़र या ऑफ़लाइन फ़ोन में सेकंडों में खोल सके।</p>
      <p><strong>2. पाँच मुख्य <code>L2_GCOV</code> और <code>L2_GUNW</code> परतों के प्रति-पास COG या Zarr मिरर:</strong> <code>HHHH</code>, <code>HVHV</code>, <code>rtcGammaToSigmaFactor</code>, वैधता मास्क और <code>GUNW coherenceMagnitude</code> को मानक COG/Zarr में उपलब्ध कराया जाए ताकि बाढ़, चक्रवात और फ़सल टीमें विशेष HDF5 पार्सर के बिना अपनी तिथियों का विश्लेषण कर सकें।</p>
      <p><strong>3. सभी उपग्रह व फ़ाउंडेशन मॉडल संग्रहों में खुला <code>.geoplugin.json</code> टाइल-बाउंड्री मैनिफ़ेस्ट:</strong> 16-फ़ील्ड <code>.geoplugin.json</code> को बढ़ावा दिया जाए जो 10 m UTM संरेखण, वास्तविक भौतिक इकाइयाँ, स्पष्ट वैधता मास्क और बिना-लेबल साइट <code>ICC</code> जानकारी दर्ज करे।</p>
      <p>किसानों, ज़िला इंजीनियरों, जल वैज्ञानिकों, शिक्षकों, छात्रों, शोधकर्ताओं एवं नागरिकों के समर्थन और हस्ताक्षर हेतु खुला,<br/><em>पहल: अमित कुमार (k.a.m.i.t@protonmail.com) · प्रमाण और ओपन एक्सप्लोरर: ${canonicalUrl}</em></p>
    `,
    t4CopyLetterBtn: 'पत्र लिंक कॉपी करें',
    t4ShareX: 'X पर साझा करें',
    t4ShareLi: 'LinkedIn पर साझा करें',
    t4ShareWa: 'WhatsApp पर साझा करें',
    t4ShareMail: 'ईमेल से साझा करें',
    t4DlMd: 'पत्र डाउनलोड करें (.md)',
    t4PrintPdf: 'प्रिंट / PDF सहेजें',
    t4SignTitle: 'इस खुले पत्र पर हस्ताक्षर करें',
    t4SigCountLabel: 'दर्ज सत्यापित हस्ताक्षर',
    t4SigCountNote: 'Cloudflare D1 में सुरक्षित · सार्वजनिक या केवल-गिनती विकल्प का सम्मान',
    t4FullNameLabel: 'पूरा नाम *',
    t4FullNamePlaceholder: 'आपका नाम',
    t4RoleLabel: 'कार्यक्षेत्र / भूमिका *',
    t4OrgLabel: 'संस्था, विश्वविद्यालय, FPO या ज़िला',
    t4OrgPlaceholder: 'जैसे: कृषि विज्ञान केंद्र, विश्वविद्यालय, या स्वतंत्र',
    t4CountryLabel: 'देश *',
    t4CountryPlaceholder: 'जैसे: भारत, अमेरिका, केन्या',
    t4CommentLabel: 'वैकल्पिक टिप्पणी (आपके काम के लिए 10 m मौसमी मैप क्यों उपयोगी हैं)',
    t4CommentPlaceholder: 'संक्षिप्त टिप्पणी (अधिकतम 400 अक्षर)',
    t4PublicCheck: 'मेरा नाम, भूमिका और संस्था सार्वजनिक हस्ताक्षर सूची में दिखाएँ (केवल गिनती में जुड़ने के लिए अनचेक करें)',
    t4SubmitSignBtn: 'NASA और ISRO के खुले पत्र पर हस्ताक्षर करें',
    t4WallTitle: 'सार्वजनिक हस्ताक्षर सूची',
    t5ScoreTitle: 'सत्यापित 120-क्षेत्र, 36-प्राथमिक-परीक्षण स्कोरकार्ड (0.0-Diff CPU रिप्ले)',
    t5ScoreLead: '21 राज्यों में 108 भारतीय क्षेत्र (36 मुख्य + 72 अखिल-भारतीय विस्तार) + 12 USCRN स्टेशन, 8 सार्वजनिक डेटा स्रोतों पर। सभी 36 परीक्षणों में: 10 पुष्ट मल्टी-सेंसर Holm जीत (0 मल्टी-सेंसर नुकसान), सीखे हुए साइडकार की 1 पुष्ट H2 हार और 25 अपुष्ट।',
    t5BtnOverview: 'मुख्य निष्कर्ष सारांश',
    t5BtnAll36: 'सभी 36 लॉक परीक्षण (तकनीकी)',
    t5BtnIcc: 'मापा गया साइट ICC तालिका (108 क्षेत्र)',
    t5AdvisorTitle: 'कार्य उपयुक्तता सलाहकार और हार्डवेयर / ऑफ़लाइन-फ़ोन प्लानर',
    t5CopyAdvisorBtn: 'सलाहकार लिंक कॉपी करें',
    t5CopyPlannerBtn: 'प्लानर लिंक कॉपी करें',
    t5GoalLabel: 'अपना क्षेत्रीय या शोध लक्ष्य चुनें',
    t5AreaLabel: 'क्षेत्र की भुजा लंबाई (km)',
    t5StackLabel: 'प्लगइन स्टैक',
    t5DeepLinksTitle: 'सीधे साझा करने योग्य लिंक निर्देशिका (1-क्लिक कॉपी)',
    t5DeepLinksLead: 'किसी भी टैब, इंटरैक्टिव ट्यूटोरियल पाठ, Marimo परिदृश्य, स्कोरकार्ड या खुले पत्र का सीधा लिंक साझा करें।',
    t5MediaTitle: 'सार्वजनिक चित्र और एनिमेटेड विज़ुअल्स (AGPL-3.0 के अंतर्गत निःशुल्क)',
    t5MediaLead: 'सभी 300-DPI चित्र और लूपिंग GIF हमारे सत्यापित 120-क्षेत्र, 36-परीक्षण अध्ययन पर आधारित हैं — लेखों, कक्षाओं और सोशल मीडिया के लिए तैयार।',
    t5DlGif: 'GIF डाउनलोड करें',
    t5DlPng: 'PNG डाउनलोड करें',
    t5CopyCaption: 'समाचार/सोशल कैप्शन कॉपी करें',
    t5CaptionCopied: 'कैप्शन कॉपी हुआ!',
    t5OpenLesson: 'इंटरैक्टिव पाठ खोलें →',
    t5ScoreOverviewHtml: `
      <table>
        <thead><tr><th>वास्तविक परीक्षण (120 क्षेत्र, 8 डेटा स्रोत)</th><th>सत्यापित परिणाम (साइट-औसत परीक्षण; पूल्ड मान अलग दर्शाए गए)</th><th>स्पष्ट निष्कर्ष</th></tr></thead>
        <tbody>
          <tr><td><strong>मानसून बादल अवरोध (0-S2)</strong><br/>48 भारतीय परीक्षण क्षेत्र (32 विस्तार)</td><td><code>ZeroAccount_AllWeather_22D</code> (6.20 MiB औसत, n=103) ने साइट-औसत Macro-F1 को <code>0.1840 &rarr; 0.2687</code> बढ़ाया (45/48 क्षेत्र; पूल्ड <code>0.2754 &rarr; 0.3730</code>; केवल ढलान+सड़क से +0.0527)। मुख्य <code>2026 NISAR</code> ने 15/16 क्षेत्रों में सुधार किया (<code>0.1553 &rarr; 0.2313</code>)।</td><td><span class="pill pill-ok">पुष्ट जीत (P2.1 व P5.2)</span></td></tr>
          <tr><td><strong>ऊपरी 5 cm मिट्टी की नमी</strong><br/>12 USCRN स्टेशन, 164 पास</td><td>12 बिना-ट्रेनिंग NISAR अंक 11/12 स्टेशनों पर 7.52 लाख-पैरामीटर न्यूरल मॉडल से बेहतर रहे (साइट RMSE <code>0.1061</code> बनाम <code>0.1319 m³/m³</code>, <code>H2.3 p_holm = 0.00391</code>)। मल्टी-सेंसर संयोजन से त्रुटि <code>0.1249 &rarr; 0.0893</code> हुई (<code>P2.4 p_holm = 0.00293</code>; <code>GWETTOP</code> बिना <code>0.0941</code>, अन्वेषी <code>p_raw = 0.00098</code>; n=70 पर पूल्ड <code>0.0870</code> बनाम NASA <code>200 m SME2</code> <code>0.11745</code>, 5/7 स्टेशन, अन्वेषी <code>p = 0.51562</code>)।</td><td><span class="pill pill-ok">पुष्ट जीत (H2.3 व P2.4)</span></td></tr>
          <tr><td><strong>हल्का लैपटॉप मॉडल (2B-S)</strong><br/>48 भारतीय परीक्षण क्षेत्र</td><td><code>ICC(ZeroAccount_Fine_32D)</code> ने <code>2B-S</code> साइट-औसत F1 <code>0.3537 &rarr; 0.3798</code> बढ़ाया (44/48 क्षेत्र; पूल्ड <code>0.5216 &rarr; 0.6057</code>), केवल 3.7–13.1 KB फ़ाइलों में। बिना-प्रोजेक्ट प्लगइन से ही <code>0.3764</code> (87% लाभ) मिलता है; अतिरिक्त ICC योगदान (+0.0034, p_raw = 0.11394) अनिश्चित है।</td><td><span class="pill pill-ok">पुष्ट जीत (P6.3 p_holm = 0.00006)</span></td></tr>
          <tr><td><strong>वन वितान ऊँचाई (GEDI RH100)</strong><br/>15 भारतीय वन क्षेत्र (5,224 सेल)</td><td><code>GeoPlugin_Fine_38D</code> ने सभी 15/15 क्षेत्रों में भीतर-साइट Spearman <code>rho</code> को <code>0.2153 &rarr; 0.3270</code> बढ़ाया (पूल्ड R² <code>0.1268 &rarr; 0.3283</code>, RMSE <code>8.58 &rarr; 7.53 m</code>)।</td><td><span class="pill pill-ok">पुष्ट जीत (P2.3 p_holm = 0.00031)</span></td></tr>
          <tr><td><strong>अखिल-भारतीय सतही जल (JRC 1984–2024)</strong><br/>48 भारतीय क्षेत्र</td><td>टाइल-केंद्रित ICC से 31–34/48 क्षेत्रों में सुधार हुआ (<code>p_raw = 0.0104–0.0136</code>), लेकिन 6-परीक्षण Holm सीमा (<code>p_holm = 0.0522–0.0544</code>) पार नहीं हुई।</td><td><span class="pill pill-warn">अपुष्ट (सीमा के निकट)</span></td></tr>
          <tr><td><strong>मोटे मौसम डेटा, FiLM और पुराने फ़सल लेबल</strong><br/>डिज़ाइन सावधानियाँ</td><td>बिना-केंद्रित मोटे मौसम/ऊँचाई डेटा (ICC ≥ 0.78) से F1 गिरा (<code>0.3188 &rarr; 0.1957</code>); 500-चरण FiLM 6/6 बार अभिसरित नहीं हुआ; 2026 रडार पर पुराने 2021–22 फ़सल लेबल (2 क्षेत्र) से प्रदर्शन गिरा।</td><td><span class="pill pill-no">स्पष्ट सीमा / सावधानी</span></td></tr>
        </tbody>
      </table>
    `,
    t5Advisories: {
      soil: { cls: 'go', badge: 'पुष्ट परिणाम (H2.3 व P2.4)', body: '12 USCRN 5 cm स्टेशनों (164 पास) पर 12 बिना-ट्रेनिंग NISAR अंक 11/12 स्टेशनों पर 7.52 लाख-पैरामीटर न्यूरल मॉडल से बेहतर रहे (0.1061 बनाम 0.1319 m³/m³, Holm p = 0.00391)। ढलान व पूर्व-मौसम जोड़ने पर औसत स्टेशन RMSE 0.1249 से घटकर 0.0893 m³/m³ हुआ (P2.4 Holm p = 0.00293; GWETTOP के बिना 0.0941, अन्वेषी p_raw = 0.00098; n = 70 पर पूल्ड 0.0870 बनाम NASA 200 m SME2 0.11745, 5/7 स्टेशन, अन्वेषी p = 0.51562)।' },
      monsoon: { cls: 'go', badge: '48 भारतीय क्षेत्रों में पुष्ट जीत (P2.1 व P5.2)', body: 'पूर्ण मानसून बादल अवरोध (0-S2) में ZeroAccount_AllWeather_22D (औसत 6.20 MiB, कोई खाता नहीं) ने 48 में से 45 क्षेत्रों में Macro-F1 को 0.1840 से 0.2687 बढ़ाया (पूल्ड 0.2754 → 0.3730, Holm p = 0.00006; केवल ढलान+सड़क से +0.0527)। मुख्य 2026 NISAR (बिना ALOS) ने 15/16 क्षेत्रों में सुधार किया।' },
      wc2bs: { cls: 'go', badge: 'हल्के 2B-S लैपटॉप मॉडल पर पुष्ट जीत (P4.1 व P6.3)', body: '28 MB के 2B-S मॉडल के साथ ZeroAccount_Fine_32D जोड़ने पर 44/48 भारतीय क्षेत्रों में F1 0.3537 से 0.3798 बढ़ा (पूल्ड 0.5216 → 0.6057, Holm p = 0.00006), केवल 3.7–13.1 KB .safetensors फ़ाइलों में। बिना-प्रोजेक्ट प्लगइन अकेले 87% लाभ देते हैं।' },
      canopy: { cls: 'go', badge: '15/15 वन क्षेत्रों में पुष्ट जीत (P2.3)', body: '15 भारतीय वन क्षेत्रों (5,224 10 m GEDI RH100 सेल) में GeoPlugin_Fine_38D ने सभी 15/15 क्षेत्रों में भीतर-साइट Spearman rho को 0.2153 से 0.3270 बढ़ाया (Holm p = 0.00031; पूल्ड R² 0.1268 → 0.3283, RMSE 8.58 → 7.53 m)।' },
      jrc: { cls: 'caution', badge: 'ICC प्रोजेक्शन के बाद अपुष्ट (JRC 1984–2024)', body: 'बिना-केंद्रित क्षेत्रीय तापमान (ICC = 0.836) ने जल मानचित्रण को नुकसान पहुँचाया। टाइल-केंद्रित करने पर 31–34/48 क्षेत्रों में सकारात्मक सुधार हुआ, पर 6-परीक्षण Holm सीमा (p_holm = 0.0522) पार नहीं हुई।' },
      coarse: { cls: 'stop', badge: 'सावधानी — जोड़ने से पहले साइट ICC जाँचें', body: 'बिना-केंद्रित मोटे मौसम/ऊँचाई डेटा (ICC ≥ 0.78) ने WorldCover F1 को 0.3188 से गिराकर 0.1957 कर दिया। टाइल-केंद्रित करने से +0.1122 की पुनर्प्राप्ति हुई (P3.1, Holm p = 0.01016)।' },
      old_crop: { cls: 'stop', badge: 'अनुशंसित नहीं — 2 क्षेत्रों पर पुराने वर्ष के फ़सल लेबल', body: '2026 रडार के साथ पुराने 2021–2022 फ़सल लेबल जोड़ने पर स्थानांतरण सटीकता गिरी (0.1725 → 0.1461)। फ़सल मानचित्रण में उसी मौसम के ताज़ा लेबल आवश्यक हैं।' },
    },
    t5GoalOptions: {
      soil: 'ऊपरी 5 cm मिट्टी की नमी (मल्टी-प्लगइन बेंचमार्क)',
      monsoon: 'मानसून बादल अवरोध (0-S2) भूमि मानचित्रण (अखिल-भारतीय पुष्ट)',
      wc2bs: 'हल्के 2B-S लैपटॉप मॉडल पर पूरे वर्ष का 10 m भूमि मानचित्रण',
      canopy: '3D वन वितान ऊँचाई (GEDI RH100 रैंकिंग)',
      jrc: 'सतही जल चक्र (JRC GSW v1.5, 1984–2024)',
      coarse: 'बिना-केंद्रित मोटे मौसम / ऊँचाई डेटा (Class II)',
      old_crop: '2021–2022 के पुराने लेबल से 2026 फ़सल मानचित्रण (B = 2)',
    },
    t5StackOptions: {
      za_aw22: 'मानसून ऑल-वेदर पैक: L-बैंड रडार + ढलान + सड़कें (22 परतें, 6.2 MiB/टाइल, बिना लॉगिन)',
      za_fine32: 'पूर्ण मुफ़्त पैक: रडार + ढलान + सड़कें + स्थानीय ठंडक (32 परतें, 19.7 MiB/टाइल, बिना लॉगिन)',
      nisar_fine38: 'पूर्ण 2026 NISAR पैक: 12 NISAR रडार सूत्र + मुफ़्त परतें (38 परतें, 845 MiB/टाइल)',
    },
    t5PlannerVolLabel: 'प्लगइन डेटा मात्रा (रास्टर + HTTP)',
    t5PlannerVolNote: (km2) => `${km2} km² · मुख्य TESSERA डाउनलोड अलग`,
    t5PlannerCpuLabel: 'प्लगइन CPU समय व संग्रहीत टाइल',
    t5PlannerCpuNote: 'GPU की आवश्यकता नहीं · <1 ms गणना',
    tips: {
      utmStack: 'ज़मीन के हर 10 m × 10 m वर्ग के लिए TESSERA के 128 स्थिर अंक पहले से मौजूद हैं। GeoPlugin नए रडार, ढलान, तापमान और सड़क डेटा को बिना AI मॉडल दोबारा ट्रेन किए ठीक उसी 10 m UTM ग्रिड पर जोड़ता है।',
      embedMorph: 'हर बिंदु भारत के 6 क्षेत्रों का वास्तविक 10 m पिक्सेल है। प्लगइन अनुपात को 0% से 100% तक बढ़ाने पर देखें कि मानसून बादलों में उलझी हुई श्रेणियाँ कैसे अलग हो जाती हैं।',
      siteIcc: 'साइट ICC (0 से 1) बताता है कि किसी अंक का अंतर अलग-अलग राज्यों के बीच है या एक ही क्षेत्र के भीतर। उच्च ICC (≥ 0.50) क्षेत्रीय शॉर्टकट का संकेत है; ChannelICCProjector स्थानीय भौतिकी बचाकर क्षेत्रीय औसत हटाता है।',
      threeSat: 'सूर्य-प्रकाश कैमरे (0.5–2.2 µm) बादलों के पार नहीं देख सकते। 5.55 cm C-बैंड रडार बादलों के पार जाता है और मुख्यतः ऊपरी पत्तियों से परावर्तित होता है। 24.2 cm L-बैंड रडार (NISAR/ALOS) बादलों के पार जाकर उपयुक्त स्थितियों में वनस्पति संरचना और सतही नमी के प्रति संवेदनशील रहता है।',
      villageGrid: 'एक आधिकारिक 200 m पिक्सेल 4 हेक्टेयर (~10 एकड़) को एक ही औसत मान में समेट देता है। 10 m पर वही वर्ग 400 अलग खेत-स्तरीय खानों में दिखता है।',
      credMode: 'बिना-खाते मोड में कोई लॉगिन नहीं चाहिए। साझा NASA मोड में सारांश खुला साझा होता है। अपनी कुंजी मोड में आपका टोकन केवल ब्राउज़र RAM में रहता है और आप परिणाम 100% निजी रख सकते हैं।',
      marimoLab: 'यह इंटरैक्टिव नोटबुक WebAssembly (Pyodide) से सीधे आपके ब्राउज़र में असली Python चलाती है। हर सेल खुलते ही अपने-आप चलता है, और आप Ctrl+. (या ⌘+.) से कोड देख व बदल सकते हैं।',
      letterPrivacy: 'आप अपना नाम सार्वजनिक हस्ताक्षर सूची में दिखा सकते हैं, या बॉक्स अनचेक करके केवल कुल संख्या में निजी रूप से जुड़ सकते हैं।',
      planner: 'किसी भी ज़िले या जलग्रहण क्षेत्र का डेटा डाउनलोड करने से पहले डाउनलोड आकार, CPU समय और ऑफ़लाइन फ़ोन संग्रहण का अनुमान देखें।',
    },
    tourSteps: [
      {
        id: 'top-tabs',
        tab: 'physics',
        selector: '.primary-tabs-bar',
        title: 'पाँच मुख्य भाग हमेशा पेज के सबसे ऊपर',
        body: 'इस ऊपरी नेविगेशन पट्टी से आप कभी भी किसी भी भाग पर जा सकते हैं। पहला टैब होम पेज और इंटरैक्टिव 3D विज्ञान दोनों का काम करता है।',
      },
      {
        id: 'lang-help',
        tab: 'physics',
        selector: '.top-utility-actions',
        title: 'भाषा बदलें (EN / हिन्दी) और कभी भी मदद खोलें',
        body: 'यहाँ से एक क्लिक में अंग्रेज़ी और हिन्दी के बीच बदलें — इंटरैक्टिव Marimo ट्यूटोरियल सहित। किसी भी समय टूर दोबारा देखने के लिए "? मदद" बटन दबाएँ।',
      },
      {
        id: 'home-3d',
        tab: 'physics',
        selector: '#card-3d-stack',
        title: '1. 3D परतें और सैटेलाइट विज्ञान',
        body: '3D स्टैक को माउस से घुमाएँ, परतों को अलग करें और देखें कि मानसून बादलों व गीली मिट्टी पर तीन अलग-अलग उपग्रह कैसे प्रतिक्रिया देते हैं।',
      },
      {
        id: 'workbench',
        tab: 'workbench',
        selector: '#card-wb-stream',
        title: '2. क्षेत्र एक्सप्लोरर और लोकल वर्कबेंच',
        body: 'कोई भी भारतीय क्षेत्र चुनें या अपने गाँव/ज़िले के निर्देशांक डालें। सब कुछ आपके अपने CPU पर चलता है — QGIS के लिए WGS84 प्रीव्यू Float32 GeoTIFF, .geoplugin.json मैनिफ़ेस्ट और 3.7–13.1 KB .safetensors रीडआउट वज़न डाउनलोड करें।',
      },
      {
        id: 'tutorial',
        tab: 'marimo',
        selector: '#card-marimo',
        title: '3. 6-चरणीय इंटरैक्टिव ट्यूटोरियल और Marimo लैब',
        body: 'एनिमेशन और छोटे अभ्यास प्रश्नों के साथ 6 चरणों में पूरा शोध समझें। यह अपने-आप चलता है और आप लाइव Python कोड भी बदल सकते हैं।',
      },
      {
        id: 'letter',
        tab: 'letter',
        selector: '#card-letter-text',
        title: '4. NASA और ISRO को खुला पत्र',
        body: 'तैयार 10 m मौसमी NISAR मैप जारी करने का सामुदायिक पत्र पढ़ें और अपना हस्ताक्षर (सार्वजनिक या केवल गिनती में) जोड़ें।',
      },
      {
        id: 'study',
        tab: 'study',
        selector: '#card-scorecard',
        title: '5. 120-क्षेत्र अध्ययन, प्लानर और मीडिया किट',
        body: 'सभी 36 लॉक परीक्षणों के परिणाम और ईमानदार सीमाएँ देखें, अपने ज़िले/फ़ोन के लिए डेटा आकार गिनें और 13 मुफ़्त GIF व 300-DPI चित्र डाउनलोड करें।',
      },
    ],
  },
};

export function getPack(lang: LangId): TranslationPack {
  return TRANSLATIONS[lang] ?? TRANSLATIONS.en;
}
