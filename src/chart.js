// T–s diagram on a <canvas>: saturation dome, isobar of the current state and the state itself.
import { domeTS, stateTP, saturationP, TC, PC, T_MIN } from './steam.js';

const COLORS = {
  ink: '#14222e', ink2: '#4a5964', rule: '#c5d0d5', sheet: '#f6f8f8',
  liquid: '#1f5a8a', vapor: '#c24a2a', mixture: '#6a4c93', critical: '#a8822e', dome: 'rgba(106, 76, 147, 0.08)',
};
const PHASE_COLOR = { liquid: COLORS.liquid, vapor: COLORS.vapor, supercritical: COLORS.critical, mixture: COLORS.mixture, satLiquid: COLORS.mixture, satVapor: COLORS.mixture };

let dome;

/** Isobar points (s, T in K) for a pressure in MPa, sampled up to tMax. */
export function isobar(p, tMax) {
  const pts = [];
  const tSat = p < PC ? saturationP(p).T : null;
  const n = 120;
  for (let i = 0; i <= n; i++) {
    const T = T_MIN + 0.01 + ((tMax - T_MIN) * i) / n;
    if (tSat && Math.abs(T - tSat) < 1e-6) continue;
    try {
      pts.push({ s: stateTP(T, p).s, T });
    } catch {
      break;
    }
    if (tSat && T < tSat && T_MIN + 0.01 + ((tMax - T_MIN) * (i + 1)) / n > tSat) {
      const sat = saturationP(p);
      pts.push({ s: sat.liquid.s, T: tSat }, { s: sat.vapor.s, T: tSat });
    }
  }
  return pts;
}

/**
 * Draws the diagram for a single `state` and/or a saturation result `sat`. `toUnit`/`fromUnit` convert
 * between K and the displayed temperature unit, which `unitLabel` names.
 */
export function drawTS(canvas, { state, sat, p, toUnit, fromUnit, unitLabel }) {
  dome ??= domeTS(90);
  const dpr = window.devicePixelRatio || 1;
  const cssW = canvas.clientWidth || 720;
  const cssH = Math.round(cssW * 0.72);
  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);
  canvas.style.height = `${cssH}px`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);

  const pointT = state?.T ?? sat?.T ?? 0;
  const tTop = Math.max(TC + 60, Math.ceil((pointT + 60) / 100) * 100);
  const sMax = Math.max(10, Math.ceil(((state?.s ?? 0) + 0.5)));
  const m = { l: 56, r: 16, t: 16, b: 42 };
  const W = cssW - m.l - m.r;
  const H = cssH - m.t - m.b;
  const x = (s) => m.l + (s / sMax) * W;
  const y = (T) => m.t + H - ((T - T_MIN) / (tTop - T_MIN)) * H;

  // grid and axes
  ctx.font = '12px Archivo, system-ui, sans-serif';
  ctx.fillStyle = COLORS.ink2;
  ctx.strokeStyle = COLORS.rule;
  ctx.lineWidth = 1;
  for (let s = 0; s <= sMax; s += 1) {
    ctx.beginPath(); ctx.moveTo(x(s), m.t); ctx.lineTo(x(s), m.t + H); ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillText(String(s), x(s), m.t + H + 16);
  }
  const tStep = tTop - T_MIN > 900 ? 200 : 100;
  for (let k = Math.ceil(toUnit(T_MIN) / tStep) * tStep; fromUnit(k) <= tTop; k += tStep) {
    const T = fromUnit(k);
    ctx.beginPath(); ctx.moveTo(m.l, y(T)); ctx.lineTo(m.l + W, y(T)); ctx.stroke();
    ctx.textAlign = 'right'; ctx.fillText(String(k), m.l - 6, y(T) + 4);
  }
  ctx.fillStyle = COLORS.ink;
  ctx.textAlign = 'center';
  ctx.fillText('s (kJ/kg·K)', m.l + W / 2, cssH - 6);
  ctx.save(); ctx.translate(14, m.t + H / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(`T (${unitLabel})`, 0, 0); ctx.restore();

  // dome fill, then the two sides in their phase colour
  ctx.beginPath();
  dome.forEach((d, i) => (i ? ctx.lineTo(x(d.sf), y(d.T)) : ctx.moveTo(x(d.sf), y(d.T))));
  [...dome].reverse().forEach((d) => ctx.lineTo(x(d.sg), y(d.T)));
  ctx.closePath(); ctx.fillStyle = COLORS.dome; ctx.fill();
  ctx.lineWidth = 2.5;
  for (const [key, color] of [['sf', COLORS.liquid], ['sg', COLORS.vapor]]) {
    ctx.beginPath();
    dome.forEach((d, i) => (i ? ctx.lineTo(x(d[key]), y(d.T)) : ctx.moveTo(x(d[key]), y(d.T))));
    ctx.strokeStyle = color; ctx.stroke();
  }
  const c = dome.at(-1);
  dot(ctx, x(c.sf), y(c.T), 5, COLORS.critical);

  // isobar of the current pressure
  if (p) {
    const pts = isobar(p, tTop).filter((q) => q.s >= 0 && q.s <= sMax);
    ctx.beginPath();
    pts.forEach((q, i) => (i ? ctx.lineTo(x(q.s), y(q.T)) : ctx.moveTo(x(q.s), y(q.T))));
    ctx.strokeStyle = COLORS.ink2; ctx.lineWidth = 1.5; ctx.setLineDash([6, 4]); ctx.stroke(); ctx.setLineDash([]);
  }

  // saturation tie line or single state
  if (sat) {
    ctx.beginPath(); ctx.moveTo(x(sat.liquid.s), y(sat.T)); ctx.lineTo(x(sat.vapor.s), y(sat.T));
    ctx.strokeStyle = COLORS.mixture; ctx.lineWidth = 2; ctx.stroke();
    dot(ctx, x(sat.liquid.s), y(sat.T), 6, COLORS.liquid);
    dot(ctx, x(sat.vapor.s), y(sat.T), 6, COLORS.vapor);
  }
  if (state) dot(ctx, x(state.s), y(state.T), 7, PHASE_COLOR[state.phase] ?? COLORS.ink, true);
}

function dot(ctx, cx, cy, r, color, ring = false) {
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = color; ctx.fill();
  ctx.lineWidth = ring ? 3 : 2; ctx.strokeStyle = COLORS.sheet; ctx.stroke();
}
