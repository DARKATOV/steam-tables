<h1 align="center">Tablas de vapor de agua</h1>

<p align="center">
  Water and steam properties from the industrial standard <strong>IAPWS-IF97</strong>, with a live T–s diagram and textbook-style tables you can export to Excel.<br>
  <a href="https://darkatov.github.io/steam-tables/"><strong>Live demo »</strong></a>
</p>

<p align="center">
  <a href="https://github.com/DARKATOV/steam-tables/actions/workflows/ci.yml"><img src="https://github.com/DARKATOV/steam-tables/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <img src="https://img.shields.io/badge/IAPWS--IF97-verified-1f5a8a" alt="IAPWS-IF97 verified">
  <img src="https://img.shields.io/badge/dependencies-0-2ea44f" alt="No dependencies">
  <img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license">
</p>

| State and T–s diagram | Saturated water | Phone |
|:---:|:---:|:---:|
| <img src="docs/screenshots/desktop-state.webp" width="380" alt="Superheated steam at 1 MPa and 300 °C with the T–s diagram"> | <img src="docs/screenshots/desktop-saturation.webp" width="380" alt="Saturated water at 150 °C with liquid, evaporation and vapour columns"> | <img src="docs/screenshots/mobile-mixture.webp" width="170" alt="Liquid–vapour mixture on a phone"> |

## What it does

- **Every phase of water**: compressed liquid, saturated liquid and vapour, liquid–vapour mixture, superheated vapour and supercritical fluid.
- **Seven ways to define a state**: saturation by temperature or by pressure, (p, T), (p, x), (T, x), (p, h) and (p, s). Inside the dome, (p, h) and (p, s) return the mixture and its quality.
- **Full property set**: T, p, v, ρ, u, h, s, cp, cv and speed of sound, plus h<sub>fg</sub>, s<sub>fg</sub>, u<sub>fg</sub> and v<sub>fg</sub> for saturation.
- **T–s diagram** with the saturation dome, the critical point, the isobar of the current state and the state itself, coloured by phase.
- **Table generator** like the appendices of a thermodynamics book: saturated water by temperature or pressure, and constant-pressure tables across liquid and vapour. Download as CSV (semicolon separated, opens directly in a Spanish Excel).
- **Units**: °C or K, and kPa, MPa or bar. Numbers accept a comma or a dot.
- **Shareable links**: the URL reopens the same calculation.

<img src="docs/screenshots/table.webp" alt="Generated constant-pressure table at 1000 kPa from compressed liquid to superheated vapour">

## Accuracy

The core (`src/if97.js`) implements the IAPWS-IF97 basic equations for the five regions, the saturation line and the boundary between regions 2 and 3, following the 2007 revision. The test suite checks every verification value published by IAPWS for v, h, u, s, c<sub>p</sub> and w in regions 1, 2, 3 and 5, the saturation pressure and temperature, and the B23 boundary, with a relative error below 10⁻⁸.

Range of validity: 0 °C to 800 °C up to 100 MPa, and 800 °C to 2000 °C up to 50 MPa.

> IF97 is the formulation used in industry. Textbook tables are usually computed with IAPWS-95, so some values differ in the last digit (for example h<sub>f</sub> at 100 °C is 419.10 kJ/kg here and 419.17 kJ/kg in Çengel).

## Architecture

```text
index.html          Page: calculator, diagram and table generator
styles.css          Layout; phase colours are shared by the result, the diagram and the tables
src/
├── if97.js         IAPWS-IF97: regions 1–5, saturation line, B23 boundary (K, MPa)
├── steam.js        States from (p,T), saturation, mixtures, inverse (p,h) and (p,s), dome
├── tables.js       Textbook tables and CSV export
├── chart.js        T–s diagram on <canvas>
├── units.js        °C/K, kPa/MPa/bar and number parsing
├── format.js       Significant digits with Spanish decimal comma
└── main.js         UI wiring and shareable URL
tests/unit/         node:test suites (IAPWS verification values, textbook checks, UI helpers)
```

No framework, no build step and no runtime dependencies: plain ES modules served as static files.

## Run it

```bash
npm start   # http://localhost:8080
npm test    # 23 tests
```

Requires Node.js 22 or later for the tests and the local server.

## License

[MIT](LICENSE) © 2026 Antonio L. Pérez Pereira (Ato Pérez)
