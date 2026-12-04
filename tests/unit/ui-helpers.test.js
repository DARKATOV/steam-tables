import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseNumber, TEMP_UNITS, PRESSURE_UNITS } from '../../src/units.js';
import { fmt, csvNumber } from '../../src/format.js';
import { steps, buildTable, toCSV, COLUMNS, MAX_ROWS } from '../../src/tables.js';

test('parseNumber accepts comma or dot and rejects garbage', () => {
  assert.equal(parseNumber('101,325'), 101.325);
  assert.equal(parseNumber(' 2.5 '), 2.5);
  assert.equal(parseNumber('1e-3'), 0.001);
  assert.ok(Number.isNaN(parseNumber('')));
  assert.ok(Number.isNaN(parseNumber('12abc')));
});

test('unit conversions round-trip', () => {
  assert.equal(TEMP_UNITS.C.toK(100), 373.15);
  assert.equal(TEMP_UNITS.C.fromK(373.15), 100);
  assert.equal(PRESSURE_UNITS.kPa.toMPa(101.325), 0.101325);
  assert.equal(PRESSURE_UNITS.bar.fromMPa(1), 10);
});

test('fmt uses Spanish decimals, significant digits and exponents', () => {
  assert.equal(fmt(2675.57, 5), '2675,6');
  assert.equal(fmt(1.0435e-3, 4), '0,001043');
  assert.equal(fmt(1.0435e-4, 4), '1,044·10⁻⁴');
  assert.equal(fmt(NaN), '—');
  assert.equal(fmt(0), '0');
  assert.equal(fmt(100, 6, true), '100');
  assert.equal(fmt(101.4180, 7, true), '101,418');
  assert.equal(csvNumber(1 / 3), '0.3333333333');
});

test('steps builds inclusive ranges and limits the size', () => {
  assert.deepEqual(steps(0, 1, 0.25), [0, 0.25, 0.5, 0.75, 1]);
  assert.deepEqual(steps(10, 25, 10), [10, 20, 25]);
  assert.throws(() => steps(0, 1e6, 1), new RegExp(`máximo es ${MAX_ROWS}`));
  assert.throws(() => steps(5, 1, 1), RangeError);
});

test('saturation table and out-of-range rows', () => {
  const rows = buildTable('satT', [373.15, 700]);
  assert.ok(Math.abs(rows[0].hfg - 2256.4) < 0.2);
  assert.match(rows[1].error, /saturación/);
});

test('isobar table crosses from liquid to vapour', () => {
  const rows = buildTable('isobar', [373.15, 473.15], 1);
  assert.equal(rows[0].phase, 'liquid');
  assert.equal(rows[1].phase, 'vapor');
});

test('CSV uses semicolons, chosen units and phase names', () => {
  const rows = buildTable('isobar', [373.15], 1);
  const csv = toCSV(rows, COLUMNS.isobar, { T: TEMP_UNITS.C.fromK, p: PRESSURE_UNITS.kPa.fromMPa }, { T: '°C', p: 'kPa' }, { liquid: 'Líquido' });
  const [head, line] = csv.split('\r\n');
  assert.ok(head.startsWith('T (°C);v (m³/kg)'));
  assert.ok(line.startsWith('100;'));
  assert.ok(line.endsWith(';Líquido'));
});
