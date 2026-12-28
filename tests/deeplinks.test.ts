// SPDX-License-Identifier: AGPL-3.0-or-later
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildCanonicalShareUrl,
  buildMarimoIframeSrc,
  parseExplorerRoute,
  serializeExplorerHash,
} from '../src/workbench/deepLinks';

describe('GeoPlugin Explorer Deep-Link Routing & Marimo WASM URLs', () => {
  it('resolves clean human-readable shortcut hashes across all five tabs', () => {
    expect(parseExplorerRoute('#monsoon')).toMatchObject({
      tab: 'physics',
      section: 'card-3d-embed',
      regime: 'monsoon',
      channel: 'alos_rvi_l',
      colorBy: 'channel',
    });
    expect(parseExplorerRoute('#marimo-soil')).toMatchObject({
      tab: 'marimo',
      scenario: 'uscrn_soil',
      marimoChannel: 'co_db_n_mean',
      showCode: false,
    });
    expect(parseExplorerRoute('#marimo-code')).toMatchObject({
      tab: 'marimo',
      showCode: true,
    });
    expect(parseExplorerRoute('#all-36-tests')).toMatchObject({
      tab: 'study',
      section: 'card-scorecard',
      view: 'tech',
    });
    expect(parseExplorerRoute('#open-letter')).toMatchObject({
      tab: 'letter',
      section: 'card-letter-text',
    });
    expect(parseExplorerRoute('#compiler')).toMatchObject({
      tab: 'workbench',
      demo: '6site',
    });
  });

  it('parses and round-trips parameterized hash routes with filters and audience lens', () => {
    const raw = '#tab=marimo&lens=research&scenario=thermal_icc&icc_filter=low_icc&color_by=channel&channel=lst_local_anom_mean';
    const parsed = parseExplorerRoute(raw);
    expect(parsed).toMatchObject({
      tab: 'marimo',
      lens: 'research',
      scenario: 'thermal_icc',
      iccFilter: 'low_icc',
      marimoColorBy: 'channel',
      marimoChannel: 'lst_local_anom_mean',
    });
    const rebuilt = serializeExplorerHash(parsed);
    expect(parseExplorerRoute(rebuilt)).toMatchObject(parsed);
  });

  it('hides Marimo code by default via view-as=present and enables edit view when showCode=true', () => {
    const defaultUrl = buildMarimoIframeSrc({
      scenario: 'monsoon_0s2',
      marimoColorBy: 'channel',
      marimoChannel: 'alos_rvi_l',
      showCode: false,
    });
    expect(defaultUrl).toContain('view-as=present');
    expect(defaultUrl).toContain('scenario=monsoon_0s2');
    expect(defaultUrl).toContain('channel=alos_rvi_l');

    const codeUrl = buildMarimoIframeSrc({
      scenario: 'uscrn_no_gwettop',
      showCode: true,
    });
    expect(codeUrl).not.toContain('view-as=present');
    expect(codeUrl).toContain('scenario=uscrn_no_gwettop');
  });

  it('builds canonical share URLs cleanly without duplicate slashes', () => {
    const url = buildCanonicalShareUrl('https://amitportal.github.io/geoplugin-explorer/', {
      tab: 'study',
      section: 'card-scorecard',
      view: 'icc',
    });
    expect(url).toBe('https://amitportal.github.io/geoplugin-explorer/#tab=study&section=card-scorecard&view=icc');
  });

  it('resolves Interactive Step-by-Step Tutorial shortcuts (#tutorial, #lesson-1..#lesson-6) and forwards lesson to Marimo', () => {
    expect(parseExplorerRoute('#tutorial')).toMatchObject({
      tab: 'marimo',
      lesson: '1',
      scenario: 'monsoon_0s2',
      showCode: false,
    });
    expect(parseExplorerRoute('#lesson-3')).toMatchObject({
      tab: 'marimo',
      lesson: '3',
      scenario: 'thermal_icc',
      marimoChannel: 'lst_local_anom_mean',
    });
    expect(parseExplorerRoute('#lesson-4')).toMatchObject({
      tab: 'marimo',
      lesson: '4',
      scenario: 'uscrn_soil',
    });

    const iframeUrl = buildMarimoIframeSrc({
      lesson: '3',
      scenario: 'thermal_icc',
      marimoColorBy: 'channel',
      marimoChannel: 'lst_local_anom_mean',
      showCode: false,
    });
    expect(iframeUrl).toContain('view-as=present');
    expect(iframeUrl).toContain('lesson=3');
    expect(iframeUrl).toContain('scenario=thermal_icc');

    const hiRoute = parseExplorerRoute('#tab=marimo&lesson=1&scenario=monsoon_0s2&lang=hi');
    expect(hiRoute.lang).toBe('hi');
    expect(serializeExplorerHash(hiRoute)).toContain('lang=hi');
    expect(buildMarimoIframeSrc(hiRoute)).toContain('lang=hi');
  });

  it('exports Marimo WASM index.html with auto_instantiate=true and on_cell_change=autorun so cells run by default', () => {
    const htmlPath = resolve(__dirname, '../public/marimo-explorer/index.html');
    const html = readFileSync(htmlPath, 'utf-8');
    expect(html).not.toContain('"auto_instantiate": false');
    expect(html).not.toContain('&quot;auto_instantiate&quot;: false');
    expect(html).toContain('"auto_instantiate": true');
    expect(html).toContain('"on_cell_change": "autorun"');
    expect(html).toContain('"configOverrides": {"runtime": {"auto_instantiate": true, "on_cell_change": "autorun", "reactive_tests": false}}');
  });
});
