// Unit conversion between the UI and the IF97 core (K, MPa).

export const TEMP_UNITS = {
  C: { label: '°C', toK: (t) => t + 273.15, fromK: (T) => T - 273.15 },
  K: { label: 'K', toK: (t) => t, fromK: (T) => T },
};

export const PRESSURE_UNITS = {
  kPa: { label: 'kPa', toMPa: (p) => p / 1000, fromMPa: (p) => p * 1000 },
  MPa: { label: 'MPa', toMPa: (p) => p, fromMPa: (p) => p },
  bar: { label: 'bar', toMPa: (p) => p / 10, fromMPa: (p) => p * 10 },
};

/** Parses a number typed with a comma or a dot as decimal separator. */
export function parseNumber(text) {
  if (typeof text === 'number') return text;
  const clean = String(text).trim().replace(/\s/g, '').replace(',', '.');
  if (clean === '' || !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(clean)) return NaN;
  return Number(clean);
}
