// SPDX-License-Identifier: AGPL-3.0-or-later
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
});
