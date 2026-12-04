// Number formatting for tables, in Spanish notation (comma as decimal separator).

/**
 * Formats with `sig` significant digits, switching to exponent notation for very small/large values.
 * With `trim`, trailing zeros after the decimal comma are dropped (for inputs such as T and p).
 */
export function fmt(value, sig = 6, trim = false) {
  if (value === undefined || value === null || Number.isNaN(value)) return '—';
  if (!Number.isFinite(value)) return '∞';
  if (value === 0) return '0';
  const abs = Math.abs(value);
  if (abs < 1e-3 || abs >= 1e7) {
    const [m, e] = value.toExponential(sig - 1).split('e');
    return `${m.replace('.', ',')}·10${superscript(Number(e))}`;
  }
  const decimals = Math.max(0, sig - 1 - Math.floor(Math.log10(abs)));
  const out = value.toFixed(Math.min(decimals, 10));
  return (trim && out.includes('.') ? out.replace(/\.?0+$/, '') : out).replace('.', ',');
}

const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const superscript = (n) => String(n).split('').map((c) => SUP[c]).join('');

/** Plain number for CSV (dot decimal, full precision). */
export const csvNumber = (v) => (Number.isFinite(v) ? String(Number(v.toPrecision(10))) : '');
