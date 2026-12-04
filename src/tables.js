// Generates printable steam tables like the ones in thermodynamics textbooks.
import { saturationT, saturationP, stateTP } from './steam.js';
import { csvNumber } from './format.js';

export const MAX_ROWS = 400;

export const TABLE_KINDS = {
  satT: 'Agua saturada por temperatura',
  satP: 'Agua saturada por presión',
  isobar: 'Propiedades a presión constante (líquido comprimido / vapor sobrecalentado)',
};

/** Values from `from` to `to` (inclusive) with `step`; throws if the table would be too long. */
export function steps(from, to, step) {
  if (!(step > 0)) throw new RangeError('El paso debe ser mayor que 0.');
  if (!(to >= from)) throw new RangeError('El valor final debe ser mayor o igual que el inicial.');
  const n = Math.floor((to - from) / step + 1e-9) + 1;
  if (n > MAX_ROWS) throw new RangeError(`La tabla tendría ${n} filas; el máximo es ${MAX_ROWS}. Aumenta el paso.`);
  const out = Array.from({ length: n }, (_, i) => Number((from + i * step).toPrecision(12)));
  if (out.at(-1) < to - 1e-9) out.push(to);
  return out;
}

/**
 * Builds a table. Inputs are in K and MPa (`values` are T for satT/isobar, p for satP).
 * Rows that fall outside the formulation are returned with an `error` message instead of failing the whole table.
 */
export function buildTable(kind, values, p) {
  return values.map((x) => {
    try {
      if (kind === 'satT' || kind === 'satP') {
        const s = kind === 'satT' ? saturationT(x) : saturationP(x);
        return { T: s.T, p: s.p, vf: s.liquid.v, vg: s.vapor.v, uf: s.liquid.u, ug: s.vapor.u, hf: s.liquid.h, hfg: s.hfg, hg: s.vapor.h, sf: s.liquid.s, sfg: s.sfg, sg: s.vapor.s };
      }
      const st = stateTP(x, p);
      return { T: st.T, p, v: st.v, rho: st.rho, u: st.u, h: st.h, s: st.s, cp: st.cp, phase: st.phase };
    } catch (e) {
      return { T: kind === 'satP' ? NaN : x, p: kind === 'satP' ? x : p, error: e.message };
    }
  });
}

export const COLUMNS = {
  sat: [
    ['T', 'T'], ['p', 'p'], ['vf', 'v_f (m³/kg)'], ['vg', 'v_g (m³/kg)'], ['uf', 'u_f (kJ/kg)'], ['ug', 'u_g (kJ/kg)'],
    ['hf', 'h_f (kJ/kg)'], ['hfg', 'h_fg (kJ/kg)'], ['hg', 'h_g (kJ/kg)'], ['sf', 's_f (kJ/kg·K)'], ['sfg', 's_fg (kJ/kg·K)'], ['sg', 's_g (kJ/kg·K)'],
  ],
  isobar: [
    ['T', 'T'], ['v', 'v (m³/kg)'], ['rho', 'ρ (kg/m³)'], ['u', 'u (kJ/kg)'], ['h', 'h (kJ/kg)'], ['s', 's (kJ/kg·K)'], ['cp', 'c_p (kJ/kg·K)'], ['phase', 'Fase'],
  ],
};

/**
 * CSV with the chosen units. `conv` maps T (K) and p (MPa) to display units; `labels` gives their names.
 * Uses ';' as separator so it opens directly in a Spanish Excel.
 */
export function toCSV(rows, columns, conv, labels, phaseNames = {}) {
  const head = columns.map(([k, name]) => (k === 'T' ? `T (${labels.T})` : k === 'p' ? `p (${labels.p})` : name));
  const lines = rows.map((r) => columns.map(([k]) => {
    if (r.error) return k === 'T' || k === 'p' ? csvNumber(k === 'T' ? conv.T(r.T) : conv.p(r.p)) : '';
    if (k === 'T') return csvNumber(conv.T(r.T));
    if (k === 'p') return csvNumber(conv.p(r.p));
    if (k === 'phase') return phaseNames[r.phase] ?? r.phase;
    return csvNumber(r[k]);
  }).join(';'));
  return [head.join(';'), ...lines].join('\r\n');
}
