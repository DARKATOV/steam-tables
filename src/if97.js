// IAPWS Industrial Formulation 1997 for the thermodynamic properties of water and steam (IAPWS-IF97).
// Units inside this module: T in K, p in MPa, rho in kg/m³, specific properties in kJ/kg, kJ/(kg·K), m³/kg, m/s.

export const R = 0.461526; // kJ/(kg·K)
export const TC = 647.096; // K
export const PC = 22.064; // MPa
export const RHOC = 322; // kg/m³
export const T_MIN = 273.15;
export const T_MAX = 1073.15;
export const T_MAX_R5 = 2273.15;
export const P_MAX = 100;
export const P_MAX_R5 = 50;

// ---------- Region 1: compressed liquid ----------
const R1 = [
  [0, -2, 0.14632971213167], [0, -1, -0.84548187169114], [0, 0, -0.3756360367204e1],
  [0, 1, 0.33855169168385e1], [0, 2, -0.95791963387872], [0, 3, 0.15772038513228],
  [0, 4, -0.16616417199501e-1], [0, 5, 0.81214629983568e-3], [1, -9, 0.28319080123804e-3],
  [1, -7, -0.60706301565874e-3], [1, -1, -0.18990068218419e-1], [1, 0, -0.32529748770505e-1],
  [1, 1, -0.21841717175414e-1], [1, 3, -0.5283835796993e-4], [2, -3, -0.47184321073267e-3],
  [2, 0, -0.30001780793026e-3], [2, 1, 0.47661393906987e-4], [2, 3, -0.44141845330846e-5],
  [2, 17, -0.72694996297594e-15], [3, -4, -0.31679644845054e-4], [3, 0, -0.28270797985312e-5],
  [3, 6, -0.85205128120103e-9], [4, -5, -0.22425281908e-5], [4, -2, -0.65171222895601e-6],
  [4, 10, -0.14341729937924e-12], [5, -8, -0.40516996860117e-6], [8, -11, -0.12734301741641e-8],
  [8, -6, -0.17424871230634e-9], [21, -29, -0.68762131295531e-18], [23, -31, 0.14478307828521e-19],
  [29, -38, 0.26335781662795e-22], [30, -39, -0.11947622640071e-22], [31, -40, 0.18228094581404e-23],
  [32, -41, -0.93537087292458e-25],
];

export function region1(T, p) {
  const pi = p / 16.53;
  const tau = 1386 / T;
  const a = 7.1 - pi;
  const b = tau - 1.222;
  let g = 0, gp = 0, gpp = 0, gt = 0, gtt = 0, gpt = 0;
  for (const [I, J, n] of R1) {
    g += n * a ** I * b ** J;
    gp += -n * I * a ** (I - 1) * b ** J;
    gpp += n * I * (I - 1) * a ** (I - 2) * b ** J;
    gt += n * J * a ** I * b ** (J - 1);
    gtt += n * J * (J - 1) * a ** I * b ** (J - 2);
    gpt += -n * I * J * a ** (I - 1) * b ** (J - 1);
  }
  const RT = R * T;
  const v = (pi * gp * RT) / (p * 1000);
  const cp = -R * tau * tau * gtt;
  const w2 = (1000 * RT * gp * gp) / ((gp - tau * gpt) ** 2 / (tau * tau * gtt) - gpp);
  return finish({
    T, p, v,
    h: RT * tau * gt,
    u: RT * (tau * gt - pi * gp),
    s: R * (tau * gt - g),
    cp,
    cv: R * (-tau * tau * gtt + (gp - tau * gpt) ** 2 / gpp),
    w: Math.sqrt(w2),
    region: 1,
  });
}

// ---------- Region 2: superheated vapour ----------
const R2_0 = [
  [0, -0.96927686500217e1], [1, 0.10086655968018e2], [-5, -0.5608791128302e-2],
  [-4, 0.71452738081455e-1], [-3, -0.40710498223928], [-2, 0.1424081917144e1],
  [-1, -0.4383951131945e1], [2, -0.28408632460772], [3, 0.21268463753307e-1],
];
const R2_R = [
  [1, 0, -0.17731742473213e-2], [1, 1, -0.17834862292358e-1], [1, 2, -0.45996013696365e-1],
  [1, 3, -0.57581259083432e-1], [1, 6, -0.5032527872793e-1], [2, 1, -0.33032641670203e-4],
  [2, 2, -0.18948987516315e-3], [2, 4, -0.39392777243355e-2], [2, 7, -0.43797295650573e-1],
  [2, 36, -0.26674547914087e-4], [3, 0, 0.20481737692309e-7], [3, 1, 0.43870667284435e-6],
  [3, 3, -0.3227767723857e-4], [3, 6, -0.15033924542148e-2], [3, 35, -0.40668253562649e-1],
  [4, 1, -0.78847309559367e-9], [4, 2, 0.12790717852285e-7], [4, 3, 0.48225372718507e-6],
  [5, 7, 0.22922076337661e-5], [6, 3, -0.16714766451061e-10], [6, 16, -0.21171472321355e-2],
  [6, 35, -0.23895741934104e2], [7, 0, -0.5905956432427e-17], [7, 11, -0.12621808899101e-5],
  [7, 25, -0.38946842435739e-1], [8, 8, 0.11256211360459e-10], [8, 36, -0.82311340897998e1],
  [9, 13, 0.19809712802088e-7], [10, 4, 0.10406965210174e-18], [10, 10, -0.10234747095929e-12],
  [10, 14, -0.10018179379511e-8], [16, 29, -0.80882908646985e-10], [16, 50, 0.10693031879409],
  [18, 57, -0.33662250574171], [20, 20, 0.89185845355421e-24], [20, 35, 0.30629316876232e-12],
  [20, 48, -0.42002467698208e-5], [21, 21, -0.59056029685639e-25], [22, 53, 0.37826947613457e-5],
  [23, 39, -0.12768608934681e-14], [24, 26, 0.73087610595061e-28], [24, 40, 0.55414715350778e-16],
  [24, 58, -0.9436970724121e-6],
];

// Shared gas-type evaluation for regions 2 and 5.
function gasRegion(T, p, Tstar, ideal, residual, shift, region) {
  const pi = p; // p* = 1 MPa
  const tau = Tstar / T;
  let g0 = Math.log(pi), g0t = 0, g0tt = 0;
  for (const [J, n] of ideal) {
    g0 += n * tau ** J;
    g0t += n * J * tau ** (J - 1);
    g0tt += n * J * (J - 1) * tau ** (J - 2);
  }
  const g0p = 1 / pi;
  const b = tau - shift;
  let gr = 0, grp = 0, grpp = 0, grt = 0, grtt = 0, grpt = 0;
  for (const [I, J, n] of residual) {
    gr += n * pi ** I * b ** J;
    grp += n * I * pi ** (I - 1) * b ** J;
    grpp += n * I * (I - 1) * pi ** (I - 2) * b ** J;
    grt += n * pi ** I * J * b ** (J - 1);
    grtt += n * pi ** I * J * (J - 1) * b ** (J - 2);
    grpt += n * I * pi ** (I - 1) * J * b ** (J - 1);
  }
  const RT = R * T;
  const gt = g0t + grt;
  const gtt = g0tt + grtt;
  const k = 1 + pi * grp - tau * pi * grpt;
  const w2 = (1000 * RT * (1 + 2 * pi * grp + pi * pi * grp * grp))
    / ((1 - pi * pi * grpp) + (k * k) / (tau * tau * gtt));
  return finish({
    T, p,
    v: (pi * (g0p + grp) * RT) / (p * 1000),
    h: RT * tau * gt,
    u: RT * (tau * gt - pi * (g0p + grp)),
    s: R * (tau * gt - (g0 + gr)),
    cp: -R * tau * tau * gtt,
    cv: R * (-tau * tau * gtt - (k * k) / (1 - pi * pi * grpp)),
    w: Math.sqrt(w2),
    region,
  });
}

export function region2(T, p) {
  return gasRegion(T, p, 540, R2_0, R2_R, 0.5, 2);
}

// ---------- Region 5: high-temperature steam ----------
const R5_0 = [
  [0, -0.13179983674201e2], [1, 0.68540841634434e1], [-3, -0.24805148933466e-1],
  [-2, 0.36901534980333], [-1, -0.31161318213925e1], [2, -0.32961626538917],
];
const R5_R = [
  [1, 1, 0.15736404855259e-2], [1, 2, 0.90153761673944e-3], [1, 3, -0.50270077677648e-2],
  [2, 3, 0.22440037409485e-5], [2, 9, -0.41163275453471e-5], [3, 7, 0.37919454822955e-7],
];

export function region5(T, p) {
  return gasRegion(T, p, 1000, R5_0, R5_R, 0, 5);
}

// ---------- Region 3: near-critical, in terms of density ----------
const R3_N1 = 0.10658070028513e1;
const R3 = [
  [0, 0, -0.15732845290239e2], [0, 1, 0.20944396974307e2], [0, 2, -0.76867707878716e1],
  [0, 7, 0.26185947787954e1], [0, 10, -0.2808078114862e1], [0, 12, 0.12053369696517e1],
  [0, 23, -0.84566812812502e-2], [1, 2, -0.12654315477714e1], [1, 6, -0.11524407806681e1],
  [1, 15, 0.88521043984318], [1, 17, -0.64207765181607], [2, 0, 0.38493460186671],
  [2, 2, -0.85214708824206], [2, 6, 0.48972281541877e1], [2, 7, -0.30502617256965e1],
  [2, 22, 0.39420536879154e-1], [2, 26, 0.12558408424308], [3, 0, -0.2799932969871],
  [3, 2, 0.1389979956946e1], [3, 4, -0.2018991502357e1], [3, 16, -0.82147637173963e-2],
  [3, 26, -0.47596035734923], [4, 0, 0.439840744735e-1], [4, 2, -0.44476435428739],
  [4, 4, 0.90572070719733], [4, 26, 0.70522450087967], [5, 1, 0.10770512626332],
  [5, 3, -0.32913623258954], [5, 26, -0.50871062041158], [6, 0, -0.22175400873096e-1],
  [6, 2, 0.94260751665092e-1], [6, 26, 0.16436278447961], [7, 2, -0.13503372241348e-1],
  [8, 26, -0.14834345352472e-1], [9, 2, 0.57922953628084e-3], [9, 26, 0.32308904703711e-2],
  [10, 0, 0.80964802996215e-4], [10, 1, -0.16557679795037e-3], [11, 26, -0.44923899061815e-4],
];

function phi3(rho, T) {
  const d = rho / RHOC;
  const t = TC / T;
  let f = R3_N1 * Math.log(d), fd = R3_N1 / d, fdd = -R3_N1 / (d * d), ft = 0, ftt = 0, fdt = 0;
  for (const [I, J, n] of R3) {
    f += n * d ** I * t ** J;
    fd += n * I * d ** (I - 1) * t ** J;
    fdd += n * I * (I - 1) * d ** (I - 2) * t ** J;
    ft += n * d ** I * J * t ** (J - 1);
    ftt += n * d ** I * J * (J - 1) * t ** (J - 2);
    fdt += n * I * d ** (I - 1) * J * t ** (J - 1);
  }
  return { d, t, f, fd, fdd, ft, ftt, fdt };
}

/** Pressure in MPa from density and temperature in region 3. */
export function pressure3(rho, T) {
  const { d, fd } = phi3(rho, T);
  return (rho * R * T * d * fd) / 1000;
}

export function region3(rho, T) {
  const { d, t, f, fd, fdd, ft, ftt, fdt } = phi3(rho, T);
  const RT = R * T;
  const k = d * fd - d * t * fdt;
  return finish({
    T,
    p: (rho * RT * d * fd) / 1000,
    v: 1 / rho,
    h: RT * (t * ft + d * fd),
    u: RT * t * ft,
    s: R * (t * ft - f),
    cp: R * (-t * t * ftt + (k * k) / (2 * d * fd + d * d * fdd)),
    cv: -R * t * t * ftt,
    w: Math.sqrt(1000 * RT * (2 * d * fd + d * d * fdd - (k * k) / (t * t * ftt))),
    region: 3,
  });
}

/**
 * Density in region 3 for a given (T, p). `side` picks the root: 'liquid' scans from high density
 * downwards and 'vapor' from low density upwards, so the first crossing is the stable branch.
 */
export function density3(T, p, side) {
  const f = (rho) => pressure3(rho, T) - p;
  const step = 2;
  let a, b;
  if (side === 'liquid') {
    a = 820; // above any region-3 density (≈ 763 kg/m³ at 623.15 K, 100 MPa)
    if (f(a) < 0) return NaN;
    for (b = a - step; b > 50; b -= step) {
      if (f(b) <= 0) break;
      a = b;
    }
  } else {
    a = 1;
    if (f(a) > 0) return NaN;
    for (b = a + step; b < 820; b += step) {
      if (f(b) >= 0) break;
      a = b;
    }
  }
  let fa = f(a);
  for (let i = 0; i < 200; i++) {
    const m = (a + b) / 2;
    const fm = f(m);
    if (Math.abs(fm) < 1e-12 || Math.abs(b - a) < 1e-12) return m;
    if ((fm < 0) === (fa < 0)) {
      a = m;
      fa = fm;
    } else {
      b = m;
    }
  }
  return (a + b) / 2;
}

// ---------- Region 4: saturation line ----------
const N4 = [
  0.11670521452767e4, -0.72421316703206e6, -0.17073846940092e2, 0.1202082470247e5,
  -0.32325550322333e7, 0.1491510861353e2, -0.48232657361591e4, 0.40511340542057e6,
  -0.23855557567849, 0.65017534844798e3,
];

/** Saturation pressure (MPa) at temperature T (K), 273.15 ≤ T ≤ 647.096. */
export function psat(T) {
  const th = T + N4[8] / (T - N4[9]);
  const A = th * th + N4[0] * th + N4[1];
  const B = N4[2] * th * th + N4[3] * th + N4[4];
  const C = N4[5] * th * th + N4[6] * th + N4[7];
  return ((2 * C) / (-B + Math.sqrt(B * B - 4 * A * C))) ** 4;
}

/** Saturation temperature (K) at pressure p (MPa), 611.213 Pa ≤ p ≤ 22.064 MPa. */
export function tsat(p) {
  const be = p ** 0.25;
  const E = be * be + N4[2] * be + N4[5];
  const F = N4[0] * be * be + N4[3] * be + N4[6];
  const G = N4[1] * be * be + N4[4] * be + N4[7];
  const D = (2 * G) / (-F - Math.sqrt(F * F - 4 * E * G));
  return (N4[9] + D - Math.sqrt((N4[9] + D) ** 2 - 4 * (N4[8] + N4[9] * D))) / 2;
}

// ---------- Boundary between regions 2 and 3 ----------
const B23 = [0.34805185628969e3, -0.11671859879975e1, 0.10192970039326e-2, 0.57254459862746e3, 0.1391883977887e2];
export const pB23 = (T) => B23[0] + B23[1] * T + B23[2] * T * T;
export const tB23 = (p) => B23[3] + Math.sqrt((p - B23[4]) / B23[2]);

function finish(st) {
  st.rho = 1 / st.v;
  return st;
}
