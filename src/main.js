import { stateTP, saturationT, saturationP, mixture, stateBy, PHASES } from './steam.js';
import { TEMP_UNITS, PRESSURE_UNITS, parseNumber } from './units.js';
import { fmt } from './format.js';
import { steps, buildTable, toCSV, COLUMNS } from './tables.js';
import { drawTS } from './chart.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const MODE_FIELDS = {
  satT: ['T'], satP: ['p'], pT: ['p', 'T'], px: ['p', 'x'], Tx: ['T', 'x'], ph: ['p', 'h'], ps: ['p', 's'],
};
const PHASE_CLASS = { liquid: 'liquid', vapor: 'vapor', supercritical: 'supercritical', mixture: 'mixture', satLiquid: 'sat', satVapor: 'sat' };

const ui = {
  tu: 'C', pu: 'kPa',
  get T() { return TEMP_UNITS[this.tu]; },
  get P() { return PRESSURE_UNITS[this.pu]; },
};
let last = null; // last result, redrawn when units change
let lastTable = null;

// ---------- units ----------
function setUnits(tu, pu, convertInputs = true) {
  const oldT = ui.T, oldP = ui.P;
  ui.tu = tu; ui.pu = pu;
  if (convertInputs) {
    convert($('#in-T'), (v) => ui.T.fromK(oldT.toK(v)));
    convert($('#in-p'), (v) => ui.P.fromMPa(oldP.toMPa(v)));
    convert($('#gen-form [name=p]'), (v) => ui.P.fromMPa(oldP.toMPa(v)));
  }
  $$('[data-unit=T]').forEach((el) => { el.textContent = ui.T.label; });
  $$('[data-unit=p]').forEach((el) => { el.textContent = ui.P.label; });
  updateGenUnits();
  if (last) render(last);
  if (lastTable) renderTable(lastTable);
}

function convert(input, fn) {
  const v = parseNumber(input.value);
  if (Number.isFinite(v)) input.value = String(Number(fn(v).toPrecision(8))).replace('.', ',');
}

// ---------- calculator ----------
function showFields(mode) {
  const wanted = MODE_FIELDS[mode];
  $$('.inputs .field').forEach((f) => { f.hidden = !wanted.includes(f.dataset.for); });
}

function read(name) {
  const input = $(`#in-${name}`);
  const v = parseNumber(input.value);
  input.setAttribute('aria-invalid', String(!Number.isFinite(v)));
  if (!Number.isFinite(v)) throw new RangeError(`Escribe un número válido en «${input.closest('.field').querySelector('span').firstChild.textContent.trim()}».`);
  return v;
}

function compute(mode) {
  const T = () => ui.T.toK(read('T'));
  const p = () => ui.P.toMPa(read('p'));
  switch (mode) {
    case 'satT': return { sat: saturationT(T()) };
    case 'satP': return { sat: saturationP(p()) };
    case 'pT': return { state: stateTP(T(), p()) };
    case 'px': { const sat = saturationP(p()); return { state: mixture(sat, read('x')), sat }; }
    case 'Tx': { const sat = saturationT(T()); return { state: mixture(sat, read('x')), sat }; }
    case 'ph': return { state: stateBy(p(), 'h', read('h')) };
    case 'ps': return { state: stateBy(p(), 's', read('s')) };
    default: throw new Error(`Modo desconocido: ${mode}`);
  }
}

const ROWS = [
  ['T', 'Temperatura', () => ui.T.label, (st) => ui.T.fromK(st.T)],
  ['p', 'Presión', () => ui.P.label, (st) => ui.P.fromMPa(st.p)],
  ['v', 'Volumen específico', () => 'm³/kg'],
  ['rho', 'Densidad', () => 'kg/m³'],
  ['u', 'Energía interna', () => 'kJ/kg'],
  ['h', 'Entalpía', () => 'kJ/kg'],
  ['s', 'Entropía', () => 'kJ/(kg·K)'],
  ['cp', 'Calor específico cp', () => 'kJ/(kg·K)'],
  ['cv', 'Calor específico cv', () => 'kJ/(kg·K)'],
  ['w', 'Velocidad del sonido', () => 'm/s'],
];

function render(res) {
  const out = $('#result');
  out.replaceChildren();
  if (res.sat && !res.state) out.append(satCard(res.sat));
  if (res.state) out.append(stateCard(res.state));
  const share = document.createElement('p');
  share.className = 'share';
  const a = document.createElement('a');
  a.href = location.href;
  a.textContent = 'Enlace a este cálculo';
  share.append(a);
  out.append(share);
  const p = res.state?.p ?? res.sat?.p;
  drawTS($('#ts'), { state: res.state, sat: res.sat, p, toUnit: ui.T.fromK, fromUnit: ui.T.toK, unitLabel: ui.T.label });
}

function card(phase, title, sub) {
  const el = document.createElement('article');
  el.className = `state phase-${PHASE_CLASS[phase]}`;
  const h = document.createElement('h3');
  h.textContent = title;
  const p = document.createElement('p');
  p.className = 'sub';
  p.textContent = sub;
  el.append(h, p);
  return el;
}

function stateCard(st) {
  const sub = [`Región ${st.region} de IAPWS-IF97`];
  if (st.x !== undefined) sub.push(`título x = ${fmt(st.x, 4)}`);
  const el = card(st.phase, PHASES[st.phase], sub.join(', '));
  const table = document.createElement('table');
  table.className = 'props';
  const body = table.createTBody();
  for (const [k, label, unit, get] of ROWS) {
    const v = get ? get(st) : st[k];
    if (Number.isNaN(v) && st.phase === 'mixture') continue;
    const tr = body.insertRow();
    tr.innerHTML = '<th scope="row"></th><td></td><td class="unit"></td>';
    tr.cells[0].textContent = label;
    tr.cells[1].textContent = k === 'T' || k === 'p' ? fmt(v, 7, true) : fmt(v, 6);
    tr.cells[2].textContent = unit();
  }
  el.append(table);
  return el;
}

function satCard(sat) {
  const el = card('mixture', 'Agua saturada', `T = ${fmt(ui.T.fromK(sat.T), 6, true)} ${ui.T.label}, p = ${fmt(ui.P.fromMPa(sat.p), 6, true)} ${ui.P.label}`);
  const table = document.createElement('table');
  table.className = 'props sat';
  table.innerHTML = '<thead><tr><th scope="col">Propiedad</th><th scope="col">Líquido f</th><th scope="col">Evaporación fg</th><th scope="col">Vapor g</th></tr></thead>';
  const body = table.createTBody();
  const fg = { v: sat.vfg, u: sat.ufg, h: sat.hfg, s: sat.sfg };
  for (const [k, label, unit] of ROWS.slice(2)) {
    const tr = body.insertRow();
    tr.innerHTML = '<th scope="row"></th><td></td><td></td><td></td>';
    tr.cells[0].innerHTML = `${label}<small></small>`;
    tr.cells[0].querySelector('small').textContent = unit();
    tr.cells[1].textContent = fmt(sat.liquid[k]);
    tr.cells[2].textContent = k in fg ? fmt(fg[k]) : '';
    tr.cells[3].textContent = fmt(sat.vapor[k]);
  }
  el.append(table);
  return el;
}

function calculate({ push = true } = {}) {
  const mode = $('#mode').value;
  const err = $('#calc-error');
  $$('.inputs input').forEach((i) => i.removeAttribute('aria-invalid'));
  try {
    last = compute(mode);
    err.hidden = true;
    if (push) saveURL(mode);
    render(last);
  } catch (e) {
    err.textContent = e.message;
    err.hidden = false;
  }
}

// ---------- shareable URL ----------
function saveURL(mode) {
  const q = new URLSearchParams({ mode, tu: ui.tu, pu: ui.pu });
  for (const f of MODE_FIELDS[mode]) q.set(f, $(`#in-${f}`).value);
  history.replaceState(null, '', `?${q}`);
}

function loadURL() {
  const q = new URLSearchParams(location.search);
  const tu = TEMP_UNITS[q.get('tu')] ? q.get('tu') : 'C';
  const pu = PRESSURE_UNITS[q.get('pu')] ? q.get('pu') : 'kPa';
  $(`input[name=tu][value=${tu}]`).checked = true;
  $(`input[name=pu][value=${pu}]`).checked = true;
  setUnits(tu, pu, false);
  const mode = MODE_FIELDS[q.get('mode')] ? q.get('mode') : 'pT';
  $('#mode').value = mode;
  for (const f of ['p', 'T', 'x', 'h', 's']) if (q.has(f)) $(`#in-${f}`).value = q.get(f);
  showFields(mode);
}

// ---------- table generator ----------
function updateGenUnits() {
  const kind = $('#gen-kind').value;
  $('[data-gen=p]').hidden = kind !== 'isobar';
  $$('[data-unit=range]').forEach((el) => { el.textContent = kind === 'satP' ? ui.P.label : ui.T.label; });
}

const GEN_DEFAULTS = {
  satT: { C: ['10', '370', '10'], K: ['280', '640', '10'] },
  satP: { kPa: ['1', '22000', '500'], MPa: ['0,001', '22', '0,5'], bar: ['0,01', '220', '5'] },
  isobar: { C: ['20', '600', '20'], K: ['300', '900', '20'] },
};

function setGenDefaults() {
  const kind = $('#gen-kind').value;
  const d = kind === 'satP' ? GEN_DEFAULTS.satP[ui.pu] : GEN_DEFAULTS[kind][ui.tu];
  const f = $('#gen-form');
  [f.from.value, f.to.value, f.step.value] = d;
}

function generate() {
  const f = $('#gen-form');
  const err = $('#gen-error');
  try {
    const kind = f.kind.value;
    const nums = ['from', 'to', 'step'].map((n) => {
      const v = parseNumber(f[n].value);
      if (!Number.isFinite(v)) throw new RangeError('Revisa los valores de «Desde», «Hasta» y «Paso».');
      return v;
    });
    const values = steps(...nums).map((v) => (kind === 'satP' ? ui.P.toMPa(v) : ui.T.toK(v)));
    let p;
    if (kind === 'isobar') {
      p = ui.P.toMPa(parseNumber(f.p.value));
      if (!Number.isFinite(p)) throw new RangeError('Escribe la presión de la tabla.');
    }
    lastTable = { kind, rows: buildTable(kind, values, p), p };
    err.hidden = true;
    renderTable(lastTable);
    $('#csv').disabled = false;
  } catch (e) {
    err.textContent = e.message;
    err.hidden = false;
  }
}

function renderTable({ kind, rows }) {
  const cols = kind === 'isobar' ? COLUMNS.isobar : COLUMNS.sat;
  const table = document.createElement('table');
  table.className = 'steam';
  const head = table.createTHead().insertRow();
  for (const [k, name] of cols) {
    const th = document.createElement('th');
    th.scope = 'col';
    th.textContent = k === 'T' ? `T (${ui.T.label})` : k === 'p' ? `p (${ui.P.label})` : name;
    head.append(th);
  }
  const body = table.createTBody();
  for (const r of rows) {
    const tr = body.insertRow();
    cols.forEach(([k], i) => {
      const td = tr.insertCell();
      if (r.error && i > 1) {
        if (i === 2) { td.colSpan = cols.length - 2; td.className = 'bad'; td.textContent = r.error; }
        else td.remove();
        return;
      }
      if (k === 'T') td.textContent = fmt(ui.T.fromK(r.T), 6, true);
      else if (k === 'p') td.textContent = fmt(ui.P.fromMPa(r.p), 6, true);
      else if (k === 'phase') { td.textContent = PHASES[r.phase]; td.className = `ph-${r.phase}`; }
      else td.textContent = fmt(r[k], k.startsWith('v') ? 5 : 6);
    });
  }
  $('#gen-out').replaceChildren(table);
}

function downloadCSV() {
  if (!lastTable) return;
  const cols = lastTable.kind === 'isobar' ? COLUMNS.isobar : COLUMNS.sat;
  const csv = toCSV(lastTable.rows, cols, { T: ui.T.fromK, p: ui.P.fromMPa }, { T: ui.T.label, p: ui.P.label }, PHASES);
  const blob = new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `tabla-vapor-${lastTable.kind}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- wiring ----------
$('#mode').addEventListener('change', (e) => { showFields(e.target.value); calculate(); });
$('#calc-form').addEventListener('submit', (e) => { e.preventDefault(); calculate(); });
$$('input[name=tu], input[name=pu]').forEach((r) => r.addEventListener('change', () => {
  setUnits($('input[name=tu]:checked').value, $('input[name=pu]:checked').value);
  if (last) saveURL($('#mode').value);
}));
$('#gen-kind').addEventListener('change', () => { updateGenUnits(); setGenDefaults(); });
$('#gen-form').addEventListener('submit', (e) => { e.preventDefault(); generate(); });
$('#csv').addEventListener('click', downloadCSV);
let resizeTimer;
window.addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => last && render(last), 150);
});

loadURL();
updateGenUnits();
calculate({ push: location.search !== '' });
