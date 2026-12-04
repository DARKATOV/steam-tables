// Verification values from the IAPWS-IF97 release (tables 5, 15, 33, 35, 36 and 42).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { region1, region2, region3, region5, psat, tsat, pB23, tB23 } from '../../src/if97.js';

const close = (actual, expected, rel = 1e-8, label = '') => {
  const err = Math.abs((actual - expected) / expected);
  assert.ok(err < rel, `${label} expected ${expected}, got ${actual} (rel. error ${err.toExponential(2)})`);
};

const check = (st, exp) => {
  for (const [k, v] of Object.entries(exp)) close(st[k], v, 1e-8, k);
};

test('region 1 (compressed liquid)', () => {
  check(region1(300, 3), { v: 0.100215168e-2, h: 0.115331273e3, u: 0.112324818e3, s: 0.392294792, cp: 0.417301218e1, w: 0.150773921e4 });
  check(region1(300, 80), { v: 0.971180894e-3, h: 0.184142828e3, u: 0.106448356e3, s: 0.368563852, cp: 0.401008987e1, w: 0.163469054e4 });
  check(region1(500, 3), { v: 0.120241800e-2, h: 0.975542239e3, u: 0.971934985e3, s: 0.258041912e1, cp: 0.465580682e1, w: 0.124071337e4 });
});

test('region 2 (superheated vapour)', () => {
  check(region2(300, 0.0035), { v: 0.394913866e2, h: 0.254991145e4, u: 0.241169160e4, s: 0.852238967e1, cp: 0.191300162e1, w: 0.427920172e3 });
  check(region2(700, 0.0035), { v: 0.923015898e2, h: 0.333568375e4, u: 0.301262819e4, s: 0.101749996e2, cp: 0.208141274e1, w: 0.644289068e3 });
  check(region2(700, 30), { v: 0.542946619e-2, h: 0.263149474e4, u: 0.246861076e4, s: 0.517540298e1, cp: 0.103505092e2, w: 0.480386523e3 });
});

test('region 3 (near critical, from density)', () => {
  check(region3(500, 650), { p: 0.255837018e2, h: 0.186343019e4, u: 0.181226279e4, s: 0.405427273e1, cp: 0.138935717e2, w: 0.502005554e3 });
  check(region3(200, 650), { p: 0.222930643e2, h: 0.237512401e4, u: 0.226365868e4, s: 0.485438792e1, cp: 0.446579342e2, w: 0.383444594e3 });
  check(region3(500, 750), { p: 0.783095639e2, h: 0.225868845e4, u: 0.210206932e4, s: 0.446971906e1, cp: 0.634165359e1, w: 0.760696041e3 });
});

test('region 5 (high-temperature steam)', () => {
  check(region5(1500, 0.5), { v: 0.138455090e1, h: 0.521976855e4, u: 0.452749310e4, s: 0.965408875e1, cp: 0.261609445e1, w: 0.917068690e3 });
  check(region5(1500, 30), { v: 0.230761299e-1, h: 0.516723514e4, u: 0.447495124e4, s: 0.772970133e1, cp: 0.272724317e1, w: 0.928548002e3 });
  check(region5(2000, 30), { v: 0.311385219e-1, h: 0.657122604e4, u: 0.563707038e4, s: 0.853640523e1, cp: 0.288569882e1, w: 0.106736948e4 });
});

test('region 4 (saturation line)', () => {
  close(psat(300), 0.353658941e-2, 1e-8, 'psat(300)');
  close(psat(500), 0.263889776e1, 1e-8, 'psat(500)');
  close(psat(600), 0.123443146e2, 1e-8, 'psat(600)');
  close(tsat(0.1), 0.372755919e3, 1e-8, 'tsat(0.1)');
  close(tsat(1), 0.453035632e3, 1e-8, 'tsat(1)');
  close(tsat(10), 0.584149488e3, 1e-8, 'tsat(10)');
});

test('boundary between regions 2 and 3', () => {
  close(pB23(623.15), 0.165291643e2, 1e-8, 'pB23');
  close(tB23(0.165291643e2), 623.15, 1e-8, 'tB23');
});
