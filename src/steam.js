// High-level steam-table API on top of IAPWS-IF97. Units: T in K, p in MPa.
import {
  region1, region2, region3, region5, density3, psat, tsat, pB23,
  TC, PC, RHOC, T_MIN, T_MAX, T_MAX_R5, P_MAX, P_MAX_R5,
} from './if97.js';

export { TC, PC, T_MIN, T_MAX, T_MAX_R5, P_MAX, P_MAX_R5, psat, tsat };

const P_TRIPLE = 611.212677e-6; // MPa

export const PHASES = {
  liquid: 'Líquido comprimido',
  vapor: 'Vapor sobrecalentado',
  supercritical: 'Fluido supercrítico',
  satLiquid: 'Líquido saturado',
  satVapor: 'Vapor saturado',
  mixture: 'Mezcla líquido-vapor',
};

function rangeError(msg) {
  return new RangeError(msg);
}

/** Single-phase state from pressure and temperature. */
export function stateTP(T, p) {
  if (!(p > 0) || p > P_MAX) throw rangeError(`La presión debe estar entre 0 y ${P_MAX} MPa.`);
  if (T < T_MIN) throw rangeError('La temperatura mínima es 0 °C (273,15 K).');
  if (T > T_MAX_R5 || (T > T_MAX && p > P_MAX_R5)) {
    throw rangeError('Fuera del rango de IAPWS-IF97: hasta 800 °C a 100 MPa, o hasta 2000 °C a 50 MPa.');
  }
  let st;
  if (T > T_MAX) st = region5(T, p);
  else if (T <= 623.15) st = p > psat(T) ? region1(T, p) : region2(T, p);
  else if (T > 863.15 || p <= pB23(T)) st = region2(T, p);
  else {
    const side = T < TC && p < psat(T) ? 'vapor' : 'liquid';
    st = region3(density3(T, p, side), T);
    st.p = p;
  }
  st.phase = phaseOf(T, p);
  return st;
}

function phaseOf(T, p) {
  if (T >= TC && p >= PC) return 'supercritical';
  if (T >= TC) return 'vapor';
  if (p >= PC) return 'liquid';
  return p > psat(T) ? 'liquid' : 'vapor';
}

function satStates(T, p) {
  if (T >= TC - 1e-9) {
    const c = region3(RHOC, TC);
    c.p = PC;
    return [c, { ...c }];
  }
  if (T <= 623.15) return [region1(T, p), region2(T, p)];
  const l = region3(density3(T, p, 'liquid'), T);
  const v = region3(density3(T, p, 'vapor'), T);
  l.p = p;
  v.p = p;
  return [l, v];
}

/** Saturated liquid and vapour at a temperature (K). */
export function saturationT(T) {
  if (T < T_MIN || T > TC) throw rangeError('En saturación la temperatura va de 0 °C a 373,946 °C (punto crítico).');
  return saturation(T, psat(T));
}

/** Saturated liquid and vapour at a pressure (MPa). */
export function saturationP(p) {
  if (p < P_TRIPLE || p > PC) throw rangeError('En saturación la presión va de 0,000611 MPa (punto triple) a 22,064 MPa (punto crítico).');
  return saturation(tsat(p), p);
}

function saturation(T, p) {
  const [f, g] = satStates(T, p);
  f.phase = 'satLiquid';
  g.phase = 'satVapor';
  return {
    T, p, liquid: f, vapor: g,
    hfg: g.h - f.h, sfg: g.s - f.s, vfg: g.v - f.v, ufg: g.u - f.u,
  };
}

/** Liquid-vapour mixture with quality x (0…1) from a saturation result. */
export function mixture(sat, x) {
  if (!(x >= 0 && x <= 1)) throw rangeError('El título x debe estar entre 0 y 1.');
  const mix = (k) => (1 - x) * sat.liquid[k] + x * sat.vapor[k];
  const v = mix('v');
  return {
    T: sat.T, p: sat.p, x, v, rho: 1 / v, u: mix('u'), h: mix('h'), s: mix('s'),
    cp: NaN, cv: NaN, w: NaN,
    phase: x === 0 ? 'satLiquid' : x === 1 ? 'satVapor' : 'mixture',
    region: 4,
  };
}

function bisect(fn, a, b, target) {
  let fa = fn(a) - target;
  const fb = fn(b) - target;
  if (fa * fb > 0) return NaN;
  for (let i = 0; i < 100; i++) {
    const m = (a + b) / 2;
    const fm = fn(m) - target;
    if (Math.abs(fm) < 1e-10 || b - a < 1e-10) return m;
    if ((fm < 0) === (fa < 0)) {
      a = m;
      fa = fm;
    } else {
      b = m;
    }
  }
  return (a + b) / 2;
}

/**
 * State from pressure and enthalpy ('h', kJ/kg) or entropy ('s', kJ/kg·K).
 * Inside the dome it returns the mixture and its quality.
 */
export function stateBy(p, prop, value) {
  if (prop !== 'h' && prop !== 's') throw new TypeError('prop debe ser "h" o "s".');
  const tMax = p <= P_MAX_R5 ? T_MAX_R5 : T_MAX;
  const at = (T) => stateTP(T, p)[prop];
  let lo = T_MIN, hi = tMax;
  if (p < PC) {
    const sat = saturationP(p);
    const f = sat.liquid[prop];
    const g = sat.vapor[prop];
    if (value >= f && value <= g) return mixture(sat, (value - f) / (g - f));
    if (value < f) hi = sat.T - 1e-9;
    else lo = sat.T + 1e-9;
  }
  const T = bisect(at, lo, hi, value);
  if (Number.isNaN(T)) throw rangeError(`No hay ningún estado con esa ${prop === 'h' ? 'entalpía' : 'entropía'} a esta presión dentro del rango de IAPWS-IF97.`);
  return stateTP(T, p);
}

/** Points of the saturation dome for a T–s diagram: [{T, sf, sg}]. */
export function domeTS(points = 80) {
  const out = [];
  for (let i = 0; i <= points; i++) {
    const T = T_MIN + ((TC - T_MIN) * (1 - (1 - i / points) ** 2));
    const s = saturationT(Math.min(T, TC));
    out.push({ T, sf: s.liquid.s, sg: s.vapor.s });
  }
  return out;
}
