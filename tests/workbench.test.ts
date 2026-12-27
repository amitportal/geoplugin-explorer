// SPDX-License-Identifier: AGPL-3.0-or-later
import { describe, expect, it } from 'vitest';
import {
  computeNisarStats12D,
  computeStats12FromPassRecords,
} from '../src/workbench/stats12Math';
import {
  dequantizeGeoTesseraNpy,
  float16ToFloat32,
  readGeoTiffBuffer,
  writeFloat32GeoTiff,
} from '../src/workbench/npyAndTiff';
import {
  fitLogisticProbe,
  fitRidgeProbe,
  getSoilMoistureDemo,
  getVillageMonsoonGridDemo,
} from '../src/workbench/localProbes';

/** Helper to construct a valid NumPy `.npy` v1.0 ArrayBuffer for unit testing. */
function makeNpyBuffer(descr: string, shape: number[], rawBytes: Uint8Array): ArrayBuffer {
  const shapeStr = shape.length === 1 ? `(${shape[0]},)` : `(${shape.join(', ')})`;
  let header = `{'descr': '${descr}', 'fortran_order': False, 'shape': ${shapeStr}, }`;
  // Pad header so (10 + headerLen) is divisible by 64 and ends with '\n'
  const rem = (10 + header.length + 1) % 64;
  const pad = rem === 0 ? 0 : 64 - rem;
  header = header + ' '.repeat(pad) + '\n';
  const headerBytes = new TextEncoder().encode(header);

  const buf = new ArrayBuffer(10 + headerBytes.length + rawBytes.length);
  const u8 = new Uint8Array(buf);
  const dv = new DataView(buf);
  u8.set([0x93, 0x4e, 0x55, 0x4d, 0x50, 0x59, 1, 0], 0);
  dv.setUint16(8, headerBytes.length, true);
  u8.set(headerBytes, 10);
  u8.set(rawBytes, 10 + headerBytes.length);
  return buf;
}

describe('NISAR_Stats_12D exact Python parity', () => {
  it('matches src/nisar_tessera/sidecar.py compute_nisar_summary_stats_12d within 1e-6', () => {
    // Golden input & output generated directly by Python `compute_nisar_summary_stats_12d`
    // covering masked passes, an all-masked pixel, a <=0.5 flag, and NaNs in seq and gunw.
    const seqNested: (number | null)[][][] = [
      [
        [-3.9996962547302246, -1.2723926305770874, 2.2375502586364746, -0.5108782052993774, 1.5649076700210571, 0.30738940834999084, 1.7507482767105103],
        [-0.5146276354789734, 1.2618886232376099, -2.0752346515655518, 0.2737619876861572, 0.6929435729980469, -0.11733827739953995, -1.9078444242477417],
        [-1.9628430604934692, -3.193925619125366, -0.22252167761325836, 0.5428183078765869, 0.6560693383216858, -1.2552882432937622, -1.959314227104187],
        [1.2889249324798584, -0.059766221791505814, 3.0265941619873047, -0.6198751330375671, -0.18046660721302032, 2.2101595401763916, -2.9265081882476807],
        [-2.1948840618133545, 0.9604583382606506, -0.42687171697616577, -4.215652942657471, 1.1440470218658447, 0.4477801024913788, -0.48408225178718567],
      ],
      [
        [-0.0955565944314003, 0.7112147212028503, 0.8821365833282471, -1.4465718269348145, -0.5305915474891663, -0.37757232785224915, -1.0279886722564697],
        [2.480797052383423, 1.3355497121810913, 4.331787586212158, -1.0550837516784668, -2.061988592147827, 1.5584521293640137, 1.0671162605285645],
        [-0.12065023928880692, 0.5448824167251587, -0.05405398830771446, -1.4468140602111816, -0.45450466871261597, -1.3547989130020142, 0.6118707656860352],
        [0.8758208155632019, -2.862011671066284, -1.4238002300262451, 1.5065175294876099, -0.11767350137233734, -0.872951090335846, -0.14046764373779297],
        [2.2452497482299805, -1.9029425382614136, -1.4117578268051147, -0.40761464834213257, 1.7407467365264893, 0.06661437451839447, -0.21617208421230316],
      ],
      [
        [null, -0.9992399215698242, 0.4027460813522339, 0.8803210258483887, 0.5066823959350586, -0.6183186769485474, 0.3047862946987152],
        [0.386522114276886, 1.8843766450881958, -2.350017547607422, -0.8172497749328613, 2.351653575897217, 2.7749905586242676, -2.2344155311584473],
        [-0.9640765190124512, -0.18563015758991241, 2.433678388595581, 0.8743695020675659, 1.7441697120666504, -1.1836837530136108, -1.255584478378296],
        [-1.2136181592941284, -1.608513593673706, -0.54277104139328, -1.9751825332641602, 1.032630205154419, 1.1088260412216187, 1.6214702129364014],
        [1.9968822002410889, 2.338984727859497, 2.420766830444336, -3.1100125312805176, -1.6107628345489502, 3.600606918334961, 0.043811436742544174],
      ],
      [
        [-0.5950698256492615, 0.01580735296010971, 0.6761218309402466, -3.628434896469116, 0.31410107016563416, 1.4773597717285156, -0.29440924525260925],
        [0.259314626455307, 1.7137750387191772, -1.8951762914657593, -0.024844013154506683, 0.9845691323280334, -3.099943161010742, -0.6487679481506348],
        [-0.5791499018669128, 1.1338049173355103, -0.48296958208084106, 0.6325950026512146, -2.5428292751312256, -2.0574727058410645, 1.2899603843688965],
        [0.923929750919342, -0.39505496621131897, 0.24934780597686768, 2.7104225158691406, 0.39270058274269104, -0.24778662621974945, 2.377027988433838],
        [0.6737104654312134, 1.0114219188690186, -1.8891218900680542, -2.2600488662719727, -0.47295838594436646, 0.7467814087867737, -2.6241934299468994],
      ],
    ];
    const metaNested: number[][][] = [
      [[1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 0], [1, 1, 1]],
      [[1, 1, 0], [1, 1, 0], [1, 1, 0], [1, 1, 0], [1, 1, 0]],
      [[1, 1, 1], [1, 1, 0.20000000298023224], [1, 1, 1], [1, 1, 1], [1, 1, 1]],
      [[1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]],
    ];
    const gunwNested: (number | null)[][] = [
      [0.6200000047683716, 0.14000000059604645, 0.20999999344348907, 0.8999999761581421],
      [null, 0.05000000074505806, 0.10000000149011612, 0.0],
      [0.44999998807907104, 0.2199999988079071, 0.11999999731779099, 0.75],
      [0.8100000023841858, 0.07999999821186066, 0.6499999761581421, 1.0],
    ];
    const expected: number[][] = [
      [-2.1680126190185547, 1.2380996942520142, -0.5609928369522095, 1.8080469369888306, -0.12176944315433502, 1.5399394035339355, 1.0144917964935303, -0.1543642282485962, 0.6200000047683716, 0.14000000059604645, 0.20999999344348907, 0.8999999761581421],
      [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.05000000074505806, 0.10000000149011612, 0.0],
      [-0.06027086451649666, 1.458189845085144, -0.11359971761703491, 1.5032868385314941, 1.178605079650879, 1.2926008701324463, 0.41817986965179443, 0.7268576622009277, 0.44999998807907104, 0.2199999988079071, 0.11999999731779099, 0.75],
      [0.1365470290184021, 0.6278651356697083, 0.6959508657455444, 0.7720224261283875, -0.668359637260437, 1.0657886266708374, -0.2648833692073822, -0.6362122297286987, 0.8100000023841858, 0.07999999821186066, 0.6499999761581421, 1.0],
    ];

    const gcovSeq = Float32Array.from(seqNested.flat(2).map((v) => (v === null ? Number.NaN : v)));
    const gcovMeta = Float32Array.from(metaNested.flat(2));
    const gunwFeat = Float32Array.from(gunwNested.flat().map((v) => (v === null ? Number.NaN : v)));

    const got = computeNisarStats12D({
      numPixels: 4,
      numPasses: 5,
      gcovSeq,
      gcovMeta,
      gunwFeat,
    });

    const expFlat = expected.flat();
    expect(got.length).toBe(expFlat.length);
    let maxAbsDiff = 0;
    for (let i = 0; i < expFlat.length; i++) {
      const diff = Math.abs(got[i] - expFlat[i]);
      if (diff > maxAbsDiff) maxAbsDiff = diff;
    }
    expect(maxAbsDiff).toBeLessThan(1e-6);
  });

  it('aggregates raw multi-pass CSV records into finite 12-D vectors', () => {
    const out = computeStats12FromPassRecords([
      { pixelId: 'P1', lon: 85.8, lat: 20.2, hhhhDb: -11.0, hvhvDb: -18.5, coherence: 0.72 },
      { pixelId: 'P1', lon: 85.8, lat: 20.2, hhhhDb: -9.5, hvhvDb: -17.2, coherence: 0.24 },
      { pixelId: 'P1', lon: 85.8, lat: 20.2, hhhhDb: -10.2, hvhvDb: -17.9, coherence: 0.50 },
    ]);
    expect(out).toHaveLength(1);
    expect(out[0].features.length).toBe(12);
    expect(Array.from(out[0].features).every((v) => Number.isFinite(v))).toBe(true);
    // Median of [0.24, 0.50, 0.72] is 0.50; min is 0.24
    expect(out[0].features[8]).toBeCloseTo(0.5, 5);
    expect(out[0].features[10]).toBeCloseTo(0.24, 5);
    expect(out[0].features[11]).toBeCloseTo(1.0, 5);
  });
});

describe('GeoTessera .npy decoding and GeoTIFF round-trip', () => {
  it('decodes IEEE-754 float16 scales and dequantizes int8 GeoTessera tiles', () => {
    // float16: 0x3C00 = 1.0, 0x3800 = 0.5
    expect(float16ToFloat32(0x3c00)).toBe(1.0);
    expect(float16ToFloat32(0x3800)).toBe(0.5);

    const gridRaw = new Uint8Array(new Int8Array([10, -20, 30, 40, -50, 60]).buffer);
    const gridBuf = makeNpyBuffer('|i1', [1, 2, 3], gridRaw);

    const scalesRaw = new Uint8Array(4);
    const sdv = new DataView(scalesRaw.buffer);
    sdv.setUint16(0, 0x3800, true); // 0.5
    sdv.setUint16(2, 0x3c00, true); // 1.0
    const scalesBuf = makeNpyBuffer('<f2', [1, 2], scalesRaw);

    const res = dequantizeGeoTesseraNpy(gridBuf, scalesBuf);
    expect(res.numPixels).toBe(2);
    expect(res.dims).toBe(3);
    expect(Array.from(res.embeddings)).toEqual([5, -10, 15, 40, -50, 60]);
  });

  it('writes a 12-band Float32 GeoTIFF readable back via geotiff with exact values and bbox', async () => {
    const demo = getVillageMonsoonGridDemo();
    const tiffBuf = writeFloat32GeoTiff({
      width: demo.width,
      height: demo.height,
      bands: demo.bands,
      bbox: demo.bbox,
    });

    const parsed = await readGeoTiffBuffer(tiffBuf);
    expect(parsed.width).toBe(24);
    expect(parsed.height).toBe(24);
    expect(parsed.bandCount).toBe(12);
    for (let i = 0; i < 4; i++) {
      expect(parsed.bbox[i]).toBeCloseTo(demo.bbox[i], 6);
    }
    for (let b = 0; b < 12; b++) {
      for (let idx = 0; idx < demo.width * demo.height; idx += 37) {
        expect(parsed.bands[b][idx]).toBeCloseTo(demo.bands[b][idx], 5);
      }
    }
  });
});

describe('Local browser Ridge and Logistic probes', () => {
  it('fits leak-free Ridge regression accurately on the soil moisture demo', () => {
    const demo = getSoilMoistureDemo();
    const X = demo.stations.map((s) => s.features12);
    const y = demo.stations.map((s) => s.observedVwc);
    const model = fitRidgeProbe(X, y, 1.0);
    expect(model.cvRmse).toBeLessThan(0.03);
    expect(model.cvR2).toBeGreaterThan(0.9);
  });

  it('fits leak-free multi-class Logistic regression accurately on the village monsoon grid demo', () => {
    const demo = getVillageMonsoonGridDemo();
    const trX = demo.trainIndices.map((idx) => Array.from(demo.stats12Flat.slice(idx * 12, (idx + 1) * 12)));
    const trY = demo.trainIndices.map((idx) => demo.trueLabels[idx]);
    const model = fitLogisticProbe(trX, trY, 1.0, 220);
    expect(model.classes.length).toBe(4);
    expect(model.cvAccuracy).toBeGreaterThan(0.9);
    expect(model.cvMacroF1).toBeGreaterThan(0.85);
  });
});
