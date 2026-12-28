// SPDX-License-Identifier: AGPL-3.0-or-later
/**
 * Deep-link parser, serializer, and Marimo WASM URL builder for GeoPlugin Explorer.
 *
 * Supports both clean human-readable shortcut hashes (e.g. `#monsoon`, `#marimo-soil`,
 * `#all-36-tests`, `#planner`, `#open-letter`) and fully parameterized hash links
 * (e.g. `#tab=marimo&scenario=monsoon_0s2&color_by=channel&channel=alos_rvi_l`).
 *
 * Author: Amit Kumar <k.a.m.i.t@protonmail.com>
 */

export type TabId = 'physics' | 'workbench' | 'marimo' | 'letter' | 'study';
export type LensId = 'all' | 'farmer' | 'gis' | 'research';
export type LangId = 'en' | 'hi';
export type MarimoLessonId = '1' | '2' | '3' | '4' | '5' | '6';
export type MarimoScenarioId =
  | 'monsoon_0s2'
  | 'worldcover_2bs'
  | 'thermal_icc'
  | 'canopy_terrain'
  | 'jrc_water'
  | 'uscrn_soil'
  | 'uscrn_no_gwettop';

export interface ExplorerRouteState {
  tab: TabId;
  section?: string;
  lens?: LensId;
  lang?: LangId;
  // Tab 1 (3D Stack, Embedding Morph & Physics)
  regime?: 'monsoon' | 'wc' | 'jrc';
  morph?: number;
  site?: string;
  stream?: 'all' | 'terrain' | 'traffic' | 'alos' | 'thermal';
  channel?: string;
  colorBy?: 'label' | 'channel';
  minPct?: number;
  maxPct?: number;
  // Tab 2 (Region Explorer & WASM Workbench)
  preset?: 'odisha' | 'assam' | 'kutch' | 'punjab' | 'bastar' | 'ghats';
  cred?: 'zero_account' | 'shared_nasa_test' | 'byok';
  demo?: '6site' | 'uscrn' | 'village';
  // Tab 3 (Interactive Tutorial & Marimo Embedding Lab)
  lesson?: MarimoLessonId;
  scenario?: MarimoScenarioId;
  mode?: 'fused_icc' | 'host_only' | 'plugin_only' | 'fused_raw';
  iccFilter?: 'all' | 'low_icc' | 'high_icc';
  marimoColorBy?: 'label' | 'channel' | 'region';
  marimoChannel?: string;
  showCode?: boolean;
  // Tab 5 (Study, Planner & Media)
  view?: 'plain' | 'tech' | 'icc';
  usecase?: 'soil' | 'monsoon' | 'wc2bs' | 'canopy' | 'jrc' | 'coarse' | 'old_crop';
  km?: number;
  stack?: 'za_aw22' | 'za_fine32' | 'nisar_fine38';
}

const VALID_TABS = new Set<TabId>(['physics', 'workbench', 'marimo', 'letter', 'study']);
const VALID_LENSES = new Set<LensId>(['all', 'farmer', 'gis', 'research']);
const VALID_LESSONS = new Set<MarimoLessonId>(['1', '2', '3', '4', '5', '6']);
const VALID_SCENARIOS = new Set<MarimoScenarioId>([
  'monsoon_0s2',
  'worldcover_2bs',
  'thermal_icc',
  'canopy_terrain',
  'jrc_water',
  'uscrn_soil',
  'uscrn_no_gwettop',
]);

export const SHORTCUT_ROUTES: Record<string, ExplorerRouteState> = {
  // Tab 1 shortcuts
  physics: { tab: 'physics' },
  explore: { tab: 'physics' },
  '3d-stack': { tab: 'physics', section: 'card-3d-stack' },
  '3d-embed': { tab: 'physics', section: 'card-3d-embed' },
  monsoon: { tab: 'physics', section: 'card-3d-embed', regime: 'monsoon', stream: 'alos', channel: 'alos_rvi_l', colorBy: 'channel' },
  'full-year': { tab: 'physics', section: 'card-3d-embed', regime: 'wc', stream: 'all', channel: 'twi_proxy_norm', colorBy: 'channel' },
  water: { tab: 'physics', section: 'card-3d-embed', regime: 'jrc', stream: 'alos', channel: 'alos_hh_db_norm', colorBy: 'channel' },
  thermal: { tab: 'physics', section: 'card-3d-embed', regime: 'wc', stream: 'thermal', channel: 'lst_local_anom_mean', colorBy: 'channel' },
  'three-satellites': { tab: 'physics', section: 'card-three-satellites' },
  'village-grid': { tab: 'physics', section: 'card-village-grid' },
  timeline: { tab: 'physics', section: 'card-timeline' },
  streams: { tab: 'physics', section: 'card-streams' },
  'nisar-12d': { tab: 'physics', section: 'card-streams' },
  // Tab 2 shortcuts
  workbench: { tab: 'workbench' },
  region: { tab: 'workbench', section: 'card-wb-stream' },
  similarity: { tab: 'workbench', section: 'card-wb-stream', demo: 'village' },
  compiler: { tab: 'workbench', section: 'card-wb-stream', demo: '6site' },
  'uscrn-bench': { tab: 'workbench', section: 'card-wb-stream', demo: 'uscrn' },
  'village-demo': { tab: 'workbench', section: 'card-wb-stream', demo: 'village' },
  upload: { tab: 'workbench', section: 'card-wb-upload' },
  catalog: { tab: 'workbench', section: 'card-wb-catalog' },
  // Tab 3 shortcuts (Interactive Tutorial & Marimo WASM Embedding Lab)
  tutorial: { tab: 'marimo', lesson: '1', scenario: 'monsoon_0s2', marimoColorBy: 'channel', marimoChannel: 'alos_rvi_l', showCode: false },
  'lesson-1': { tab: 'marimo', lesson: '1', scenario: 'monsoon_0s2', marimoColorBy: 'channel', marimoChannel: 'alos_rvi_l', showCode: false },
  'lesson-2': { tab: 'marimo', lesson: '2', scenario: 'worldcover_2bs', marimoColorBy: 'label', marimoChannel: 'twi_proxy_norm', showCode: false },
  'lesson-3': { tab: 'marimo', lesson: '3', scenario: 'thermal_icc', marimoColorBy: 'channel', marimoChannel: 'lst_local_anom_mean', showCode: false },
  'lesson-4': { tab: 'marimo', lesson: '4', scenario: 'uscrn_soil', marimoColorBy: 'channel', marimoChannel: 'co_db_n_mean', showCode: false },
  'lesson-5': { tab: 'marimo', lesson: '5', scenario: 'canopy_terrain', marimoColorBy: 'channel', marimoChannel: 'slope_deg_norm', showCode: false },
  'lesson-6': { tab: 'marimo', lesson: '6', scenario: 'uscrn_no_gwettop', marimoColorBy: 'channel', marimoChannel: 'log1p_rain_prev_72h', showCode: false },
  marimo: { tab: 'marimo', lesson: '1', scenario: 'monsoon_0s2', showCode: false },
  'marimo-monsoon': { tab: 'marimo', lesson: '1', scenario: 'monsoon_0s2', marimoColorBy: 'channel', marimoChannel: 'alos_rvi_l', showCode: false },
  'marimo-worldcover': { tab: 'marimo', lesson: '2', scenario: 'worldcover_2bs', marimoColorBy: 'label', showCode: false },
  'marimo-thermal': { tab: 'marimo', lesson: '3', scenario: 'thermal_icc', marimoColorBy: 'channel', marimoChannel: 'lst_local_anom_mean', showCode: false },
  'marimo-canopy': { tab: 'marimo', lesson: '5', scenario: 'canopy_terrain', marimoColorBy: 'channel', marimoChannel: 'slope_deg_norm', showCode: false },
  'marimo-water': { tab: 'marimo', lesson: '5', scenario: 'jrc_water', marimoColorBy: 'label', showCode: false },
  'marimo-soil': { tab: 'marimo', lesson: '4', scenario: 'uscrn_soil', marimoColorBy: 'channel', marimoChannel: 'co_db_n_mean', showCode: false },
  'marimo-no-gwettop': { tab: 'marimo', lesson: '6', scenario: 'uscrn_no_gwettop', marimoColorBy: 'channel', marimoChannel: 'log1p_rain_prev_72h', showCode: false },
  'marimo-code': { tab: 'marimo', lesson: '6', scenario: 'monsoon_0s2', showCode: true },
  // Tab 4 shortcuts (Open Letter)
  letter: { tab: 'letter' },
  'open-letter': { tab: 'letter', section: 'card-letter-text' },
  'sign-letter': { tab: 'letter', section: 'card-letter-sign' },
  // Tab 5 shortcuts (Study, Planner & Media)
  study: { tab: 'study' },
  scorecard: { tab: 'study', section: 'card-scorecard', view: 'plain' },
  'all-36-tests': { tab: 'study', section: 'card-scorecard', view: 'tech' },
  'icc-table': { tab: 'study', section: 'card-scorecard', view: 'icc' },
  advisor: { tab: 'study', section: 'card-advisor' },
  soil: { tab: 'study', section: 'card-advisor', usecase: 'soil' },
  canopy: { tab: 'study', section: 'card-advisor', usecase: 'canopy' },
  planner: { tab: 'study', section: 'card-planner' },
  media: { tab: 'study', section: 'card-media' },
};

function clampInt(val: string | null, lo: number, hi: number): number | undefined {
  if (val === null || val === '') return undefined;
  const n = Number(val);
  if (!Number.isFinite(n)) return undefined;
  return Math.max(lo, Math.min(hi, Math.round(n)));
}

export function parseExplorerRoute(hash: string, search = ''): ExplorerRouteState {
  const cleanHash = (hash || '').replace(/^#\/?/, '').trim();
  const cleanSearch = (search || '').replace(/^\?/, '').trim();

  // Direct shortcut hash (e.g., #marimo-monsoon, #all-36-tests, #open-letter)
  if (cleanHash && !cleanHash.includes('=') && !cleanHash.includes('&')) {
    const lower = cleanHash.toLowerCase();
    const shortcut = SHORTCUT_ROUTES[lower];
    if (shortcut) {
      return { ...shortcut };
    }
    if (VALID_TABS.has(lower as TabId)) {
      return { tab: lower as TabId };
    }
  }

  // Merge search params + hash params (hash takes precedence)
  const params = new URLSearchParams(cleanSearch);
  if (cleanHash.includes('=')) {
    const hp = new URLSearchParams(cleanHash);
    hp.forEach((v, k) => params.set(k, v));
  }

  // Allow shortcut prefix like `#marimo?scenario=uscrn_soil`
  let prefixShortcut: ExplorerRouteState | undefined;
  if (cleanHash.includes('?')) {
    const [prefix, qs] = cleanHash.split('?', 2);
    prefixShortcut = SHORTCUT_ROUTES[prefix.toLowerCase()];
    const hp = new URLSearchParams(qs);
    hp.forEach((v, k) => params.set(k, v));
  }

  const rawTab = (params.get('tab') || prefixShortcut?.tab || 'physics').toLowerCase();
  const tab: TabId = VALID_TABS.has(rawTab as TabId) ? (rawTab as TabId) : 'physics';
  const state: ExplorerRouteState = { ...(prefixShortcut ?? {}), tab };

  const section = params.get('section');
  if (section) state.section = section;

  const lens = params.get('lens')?.toLowerCase();
  if (lens && VALID_LENSES.has(lens as LensId)) state.lens = lens as LensId;

  const lang = params.get('lang')?.toLowerCase();
  if (lang === 'en' || lang === 'hi') state.lang = lang;

  const regime = params.get('regime')?.toLowerCase();
  if (regime === 'monsoon' || regime === 'wc' || regime === 'jrc') state.regime = regime;

  const morph = clampInt(params.get('morph'), 0, 100);
  if (morph !== undefined) state.morph = morph;

  const site = params.get('site');
  if (site) state.site = site;

  const stream = params.get('stream')?.toLowerCase();
  if (stream === 'all' || stream === 'terrain' || stream === 'traffic' || stream === 'alos' || stream === 'thermal') {
    state.stream = stream;
  }

  const channel = params.get('channel');
  if (channel) {
    if (tab === 'marimo') state.marimoChannel = channel;
    else state.channel = channel;
  }

  const colorBy = params.get('color_by')?.toLowerCase();
  if (tab === 'marimo') {
    if (colorBy === 'label' || colorBy === 'channel' || colorBy === 'region') state.marimoColorBy = colorBy;
  } else if (colorBy === 'label' || colorBy === 'channel') {
    state.colorBy = colorBy;
  }

  const minPct = clampInt(params.get('min_pct'), 0, 100);
  const maxPct = clampInt(params.get('max_pct'), 0, 100);
  if (minPct !== undefined) state.minPct = minPct;
  if (maxPct !== undefined) state.maxPct = maxPct;

  const preset = params.get('preset')?.toLowerCase();
  if (preset === 'odisha' || preset === 'assam' || preset === 'kutch' || preset === 'punjab' || preset === 'bastar' || preset === 'ghats') {
    state.preset = preset;
  }

  const cred = params.get('cred')?.toLowerCase();
  if (cred === 'zero_account' || cred === 'shared_nasa_test' || cred === 'byok') state.cred = cred;

  const demo = params.get('demo')?.toLowerCase();
  if (demo === '6site' || demo === 'uscrn' || demo === 'village') state.demo = demo;

  const lesson = params.get('lesson')?.trim();
  if (lesson && VALID_LESSONS.has(lesson as MarimoLessonId)) {
    state.lesson = lesson as MarimoLessonId;
  }

  const scenario = params.get('scenario')?.toLowerCase();
  if (scenario && VALID_SCENARIOS.has(scenario as MarimoScenarioId)) {
    state.scenario = scenario as MarimoScenarioId;
  }

  const mode = params.get('mode')?.toLowerCase();
  if (mode === 'fused_icc' || mode === 'host_only' || mode === 'plugin_only' || mode === 'fused_raw') {
    state.mode = mode;
  }

  const iccFilter = params.get('icc_filter')?.toLowerCase();
  if (iccFilter === 'all' || iccFilter === 'low_icc' || iccFilter === 'high_icc') {
    state.iccFilter = iccFilter;
  }

  const code = params.get('code');
  if (code === '1' || code === 'true') state.showCode = true;
  else if (code === '0' || code === 'false') state.showCode = false;

  const view = params.get('view')?.toLowerCase();
  if (view === 'plain' || view === 'tech' || view === 'icc') state.view = view;

  const usecase = params.get('usecase')?.toLowerCase();
  if (
    usecase === 'soil' ||
    usecase === 'monsoon' ||
    usecase === 'wc2bs' ||
    usecase === 'canopy' ||
    usecase === 'jrc' ||
    usecase === 'coarse' ||
    usecase === 'old_crop'
  ) {
    state.usecase = usecase;
  }

  const km = clampInt(params.get('km'), 1, 150);
  if (km !== undefined) state.km = km;

  const stack = params.get('stack')?.toLowerCase();
  if (stack === 'za_aw22' || stack === 'za_fine32' || stack === 'nisar_fine38') state.stack = stack;

  return state;
}

export function serializeExplorerHash(state: Partial<ExplorerRouteState>): string {
  const tab = state.tab ?? 'physics';
  const p = new URLSearchParams();
  p.set('tab', tab);
  if (state.section) p.set('section', state.section);
  if (state.lens && state.lens !== 'all') p.set('lens', state.lens);
  if (state.lang && state.lang !== 'en') p.set('lang', state.lang);

  if (tab === 'physics') {
    if (state.regime && state.regime !== 'monsoon') p.set('regime', state.regime);
    if (state.morph !== undefined && state.morph !== 100) p.set('morph', String(state.morph));
    if (state.site && state.site !== 'all') p.set('site', state.site);
    if (state.stream && state.stream !== 'all') p.set('stream', state.stream);
    if (state.channel) p.set('channel', state.channel);
    if (state.colorBy && state.colorBy !== 'label') p.set('color_by', state.colorBy);
    if (state.minPct !== undefined && state.minPct > 0) p.set('min_pct', String(state.minPct));
    if (state.maxPct !== undefined && state.maxPct < 100) p.set('max_pct', String(state.maxPct));
  } else if (tab === 'workbench') {
    if (state.preset) p.set('preset', state.preset);
    if (state.cred && state.cred !== 'zero_account') p.set('cred', state.cred);
    if (state.demo) p.set('demo', state.demo);
  } else if (tab === 'marimo') {
    if (state.lesson) p.set('lesson', state.lesson);
    if (state.scenario) p.set('scenario', state.scenario);
    if (state.mode && state.mode !== 'fused_icc') p.set('mode', state.mode);
    if (state.iccFilter && state.iccFilter !== 'all') p.set('icc_filter', state.iccFilter);
    if (state.marimoColorBy && state.marimoColorBy !== 'label') p.set('color_by', state.marimoColorBy);
    if (state.marimoChannel) p.set('channel', state.marimoChannel);
    if (state.showCode) p.set('code', '1');
  } else if (tab === 'study') {
    if (state.view && state.view !== 'plain') p.set('view', state.view);
    if (state.usecase && state.usecase !== 'soil') p.set('usecase', state.usecase);
    if (state.km !== undefined && state.km !== 11) p.set('km', String(state.km));
    if (state.stack && state.stack !== 'za_aw22') p.set('stack', state.stack);
  }

  return `#${p.toString()}`;
}

export function buildCanonicalShareUrl(canonicalBase: string, state: Partial<ExplorerRouteState>): string {
  const base = canonicalBase.replace(/\/+$/, '');
  return `${base}/${serializeExplorerHash(state)}`;
}

export function buildMarimoIframeSrc(state: Partial<ExplorerRouteState>, baseHref = './marimo-explorer/index.html'): string {
  const p = new URLSearchParams();
  // Default: hide code cleanly in Marimo's interactive App View (`view-as=present`)
  // while keeping `--mode edit` enabled so users can toggle code on, edit cells, and rerun on browser CPU.
  if (!state.showCode) {
    p.set('view-as', 'present');
  }
  if (state.lang && state.lang !== 'en') p.set('lang', state.lang);
  if (state.lesson) p.set('lesson', state.lesson);
  if (state.scenario) p.set('scenario', state.scenario);
  if (state.mode) p.set('mode', state.mode);
  if (state.iccFilter) p.set('icc_filter', state.iccFilter);
  if (state.marimoColorBy) p.set('color_by', state.marimoColorBy);
  if (state.marimoChannel) p.set('channel', state.marimoChannel);
  const qs = p.toString();
  return qs ? `${baseHref}?${qs}` : baseHref;
}
