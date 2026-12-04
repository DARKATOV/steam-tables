import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stateTP, saturationT, saturationP, mixture, stateBy, domeTS, TC, PC } from '../../src/steam.js';

const near = (a, b, tol, label) => assert.ok(Math.abs(a - b) <= tol, `${label}: expected ${b} ± ${tol}, got ${a}`);

test('textbook saturation values at 100 °C', () => {
  const s = saturationT(373.15);
  near(s.p * 1000, 101.418, 0.01, 'psat kPa');
  near(s.liquid.h, 419.10, 0.05, 'hf');
  near(s.vapor.h, 2675.6, 0.1, 'hg');
  near(s.hfg, 2256.4, 0.1, 'hfg');
  near(s.liquid.s, 1.3072, 0.0005, 'sf');
  near(s.vapor.s, 7.3541, 0.0005, 'sg');
  near(s.vapor.v, 1.6720, 0.0005, 'vg');
});

test('saturation by pressure at 1 MPa', () => {
  const s = saturationP(1);
  near(s.T - 273.15, 179.88, 0.01, 'Tsat °C');
  near(s.liquid.h, 762.5, 0.2, 'hf');
  near(s.vapor.h, 2777.1, 0.2, 'hg');
});

test('near-critical saturation uses region 3 and closes at the critical point', () => {
  const s = saturationT(640);
  assert.equal(s.liquid.region, 3);
  assert.ok(s.liquid.rho > s.vapor.rho, 'liquid denser than vapour');
  near(s.liquid.p, s.p, 1e-9, 'p liquid');
  const c = saturationT(TC);
  near(c.liquid.rho, c.vapor.rho, 1e-9, 'critical densities');
  near(c.p, PC, 1e-3, 'critical pressure');
});

test('superheated steam 1 MPa, 300 °C', () => {
  const st = stateTP(573.15, 1);
  assert.equal(st.phase, 'vapor');
  near(st.h, 3051.6, 0.5, 'h');
  near(st.s, 7.1246, 0.002, 's');
  near(st.v, 0.25799, 0.0002, 'v');
});

test('compressed liquid and supercritical classification', () => {
  assert.equal(stateTP(353.15, 5).phase, 'liquid');
  const sc = stateTP(650, 25);
  assert.equal(sc.phase, 'supercritical');
  assert.equal(sc.region, 3);
  assert.equal(stateTP(1300, 10).region, 5);
});

test('region 3 from (T, p) round-trips the pressure', () => {
  const st = stateTP(650, 30);
  assert.equal(st.region, 3);
  near(st.p, 30, 1e-9, 'p');
});

test('mixture interpolates with the quality', () => {
  const sat = saturationP(0.1);
  const m = mixture(sat, 0.9);
  near(m.h, 0.1 * sat.liquid.h + 0.9 * sat.vapor.h, 1e-9, 'h');
  assert.equal(m.phase, 'mixture');
  assert.throws(() => mixture(sat, 1.2), RangeError);
});

test('state by (p, h) and (p, s) inverts stateTP and finds the quality', () => {
  const st = stateTP(673.15, 2);
  near(stateBy(2, 'h', st.h).T, 673.15, 1e-6, 'T from h');
  near(stateBy(2, 's', st.s).T, 673.15, 1e-6, 'T from s');
  const sat = saturationP(0.5);
  const m = stateBy(0.5, 'h', sat.liquid.h + 0.25 * sat.hfg);
  near(m.x, 0.25, 1e-9, 'x');
  const liq = stateBy(5, 'h', stateTP(353.15, 5).h);
  near(liq.T, 353.15, 1e-6, 'compressed liquid');
});

test('out-of-range inputs raise RangeError with a message', () => {
  assert.throws(() => stateTP(300, 120), RangeError);
  assert.throws(() => stateTP(260, 1), RangeError);
  assert.throws(() => saturationT(700), RangeError);
  assert.throws(() => saturationP(30), RangeError);
});

test('dome points are ordered and close at the critical point', () => {
  const d = domeTS(40);
  assert.equal(d.length, 41);
  assert.ok(d[0].sf < d[0].sg);
  near(d.at(-1).sf, d.at(-1).sg, 1e-9, 'critical');
});
