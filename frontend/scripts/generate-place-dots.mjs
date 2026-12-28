// Regenerates src/data/placeDots.ts for the "Where my work runs" map.
// Needs: npm i --no-save world-atlas topojson-client d3-geo, plus the Bengaluru (BBMP, OSM relation 7902476)
// boundary as GeoJSON from Nominatim. Map data (c) OpenStreetMap contributors, Natural Earth.

// One-off generator for src/data/placeDots.ts.
// Usage: node generate-places.mjs <output-file> <bengaluru.geojson>
import { readFileSync, writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';
import { geoContains } from 'd3-geo';

const [out, osmPath] = process.argv.slice(2);
if (!out || !osmPath) throw new Error('Usage: node generate-places.mjs <output-file> <bengaluru.geojson>');

// ── Main map: region and projection (plain equirectangular, as before) ──────────
const WEST = 33;
const EAST = 103;
const SOUTH = -1;
const NORTH = 41;
const WIDTH = 1000;
const K = WIDTH / (EAST - WEST); // viewBox units per degree
const HEIGHT = +((NORTH - SOUTH) * K).toFixed(1);
const STEP = 0.85; // degrees between dots
const r1 = (v) => Math.round(v * 10) / 10;
const latLabel = (v) => (v < 0 ? `${-v}°S` : `${v}°N`);
const fmt = (v) => {
  const s = (Math.round(v * 100) / 100).toString();
  return s.startsWith('0.') ? s.slice(1) : s.startsWith('-0.') ? `-${s.slice(2)}` : s;
};
const project = (lon, lat) => [(lon - WEST) * K, (NORTH - lat) * K];

const load = (name) => JSON.parse(readFileSync(new URL(`./node_modules/world-atlas/${name}`, import.meta.url), 'utf8'));
const land50 = load('land-50m.json');
const land = feature(land50, land50.objects.land);
const c110 = load('countries-110m.json');
const c50 = load('countries-50m.json');
const c10 = load('countries-10m.json');
const countries110 = feature(c110, c110.objects.countries).features;
const countries50 = feature(c50, c50.objects.countries).features;
const countries10 = feature(c10, c10.objects.countries).features;
const by = (list, name) => {
  const f = list.find((x) => x.properties.name === name);
  if (!f) throw new Error(`missing ${name}`);
  return f;
};

// ── India: Natural Earth draws the de facto line in Kashmir. The site belongs to an
// Indian developer, so India is drawn with its official boundary: Jammu and Kashmir
// and Ladakh in full. These points approximate that boundary at 110m detail.
// (Unchanged from the previous generator.) ──
const CLAIM = [
  [73.65, 33.05],
  [73.4, 34.0],
  [73.3, 34.7],
  [72.95, 35.35],
  [72.55, 36.05],
  [73.2, 36.8],
  [74.07, 36.84],
  [74.58, 37.02],
  [75.16, 37.13],
  [75.85, 36.95],
  [76.6, 36.65],
  [77.4, 36.35],
  [78.3, 36.2],
  [79.2, 36.0],
  [80.2, 35.8],
  [80.35, 35.25],
  [79.95, 34.75],
  [79.55, 34.38],
  [79.45, 33.75],
];
const near = (a, b) => Math.abs(a[0] - b[0]) < 0.01 && Math.abs(a[1] - b[1]) < 0.01;
const india110 = by(countries110, 'India').geometry.coordinates[0];
const from = india110.findIndex((p) => near(p, [74.451, 32.765]));
const to = india110.findIndex((p) => near(p, [79.21, 32.994]));
if (from < 0 || to < 0 || to <= from) throw new Error(`India splice points not found: ${from} ${to}`);
const indiaRing = [...india110.slice(0, from + 1), ...CLAIM, ...india110.slice(to)];
// The claimed area on its own, closed back through Indian territory, for the dot test.
const claimRing = [india110[from], ...CLAIM, india110[to], [77.5, 32.6], [75.6, 32.3], india110[from]];

function inRing(ring, [x, y]) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

const india50 = by(countries50, 'India');
const kuwait50 = by(countries50, 'Kuwait');
const saudi50 = by(countries50, 'Saudi Arabia');
const which = (pt) => {
  if (geoContains(india50, pt) || inRing(claimRing, pt) || inRing(indiaRing, pt)) return 'india';
  if (geoContains(kuwait50, pt)) return 'kuwait';
  if (geoContains(saudi50, pt)) return 'saudi';
  return null;
};

// ── Dot grid: only the three countries, one zero-length subpath per dot. ──
const rows = { india: new Map(), kuwait: new Map(), saudi: new Map() };
const counts = { india: 0, kuwait: 0, saudi: 0 };
const cols = Math.floor((EAST - WEST) / STEP + 1e-9);
const rowCount = Math.floor((NORTH - SOUTH) / STEP + 1e-9);
for (let j = 0; j < rowCount; j += 1) {
  const lat = NORTH - STEP / 2 - j * STEP;
  for (let i = 0; i < cols; i += 1) {
    const lon = WEST + STEP / 2 + i * STEP;
    if (!geoContains(land, [lon, lat])) continue;
    const key = which([lon, lat]);
    if (!key) continue;
    if (!rows[key].has(j)) rows[key].set(j, []);
    rows[key].get(j).push(i);
    counts[key] += 1;
  }
}
// Report lone dots (no neighbour in the 8 cells around): offshore islands at this scale.
const lonely = [];
for (const key of ['india', 'saudi']) {
  const has = (j, i) => rows[key].get(j)?.includes(i);
  for (const [j, list] of rows[key]) {
    for (const i of list) {
      let neighbours = 0;
      for (let dj = -1; dj <= 1; dj += 1) for (let di = -1; di <= 1; di += 1) if ((dj || di) && has(j + dj, i + di)) neighbours += 1;
      if (neighbours === 0) lonely.push([key, +(WEST + STEP / 2 + i * STEP).toFixed(3), +(NORTH - STEP / 2 - j * STEP).toFixed(3)]);
    }
  }
}
console.log('lone dots (kept)', JSON.stringify(lonely));

const GAP = STEP * K;
const gridPath = (map, x0, y0, gap) => {
  let d = '';
  for (const [j, list] of [...map.entries()].sort((a, b) => a[0] - b[0])) {
    const y = y0 + j * gap;
    list.forEach((i, n) => {
      if (n === 0) d += `M${fmt(x0 + i * gap)} ${fmt(y)}h0`;
      else d += `m${fmt((i - list[n - 1]) * gap)} 0h0`;
    });
  }
  return d;
};

// ── Outlines ──
const ringPath = (ring, proj, minStep = 0) => {
  let d = '';
  let prev = null;
  let first = null;
  ring.forEach((p, n) => {
    const [x, y] = proj(p[0], p[1]).map(r1);
    if (prev && Math.hypot(prev[0] - x, prev[1] - y) <= minStep && n < ring.length - 1) return;
    if (prev && prev[0] === x && prev[1] === y) return;
    d += first ? `L${fmt(x)} ${fmt(y)}` : `M${fmt(x)} ${fmt(y)}`;
    if (!first) first = [x, y];
    prev = [x, y];
  });
  return `${d}Z`;
};
const geometryPath = (geometry, proj, minStep = 0) => {
  const polys = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  return polys.map((poly) => poly.map((ring) => ringPath(ring, proj, minStep)).join('')).join('');
};

const outlines = {
  india: ringPath(indiaRing, project),
  kuwait: geometryPath(kuwait50.geometry, project),
  saudi: geometryPath(by(countries110, 'Saudi Arabia').geometry, project),
};
const dots = {
  india: gridPath(rows.india, GAP / 2, GAP / 2, GAP),
  kuwait: gridPath(rows.kuwait, GAP / 2, GAP / 2, GAP),
  saudi: gridPath(rows.saudi, GAP / 2, GAP / 2, GAP),
};

// ── Lenses: one place drawn large in its own circle. Local units: a 200 × 200 square,
// the lens circle centred at (100, 100) with radius 100. Local equirectangular projection
// with the true aspect at the place's latitude. ──
const LENS = 200;
const C = LENS / 2;
function lens({ geometry, pin, fill, gap }) {
  const polys = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
  const all = polys.flat(2);
  const lons = all.map((p) => p[0]);
  const lats = all.map((p) => p[1]);
  const lon0 = (Math.min(...lons) + Math.max(...lons)) / 2;
  const lat0 = (Math.min(...lats) + Math.max(...lats)) / 2;
  const cos = Math.cos((lat0 * Math.PI) / 180);
  // Scale so the farthest outline point sits `fill` units from the centre.
  const far = Math.max(...all.map(([lon, lat]) => Math.hypot((lon - lon0) * cos, lat - lat0)));
  const s = fill / far;
  const proj = (lon, lat) => [C + (lon - lon0) * cos * s, C - (lat - lat0) * s];
  const unproj = (x, y) => [lon0 + (x - C) / (cos * s), lat0 - (y - C) / s];
  // Planar even-odd test over every ring: right for areas this small, whatever the winding
  // order (Nominatim returns RFC 7946 rings, world-atlas the d3 convention).
  const rings = polys.flat();
  const inside = (pt) => rings.reduce((acc, ring) => (inRing(ring, pt) ? !acc : acc), false);

  // Dot grid centred on the lens, so the pattern is symmetric in the circle.
  const n = Math.ceil(C / gap);
  const grid = new Map();
  let count = 0;
  for (let j = -n; j <= n; j += 1) {
    for (let i = -n; i <= n; i += 1) {
      const x = C + i * gap;
      const y = C + j * gap;
      if (Math.hypot(x - C, y - C) > C - gap) continue;
      if (!inside(unproj(x, y))) continue;
      if (!grid.has(j + n)) grid.set(j + n, []);
      grid.get(j + n).push(i + n);
      count += 1;
    }
  }
  // Every island gets at least one dot, at the grid point nearest its centre.
  const extra = [];
  for (const poly of polys) {
    const ring = poly[0];
    const pts = ring.map(([lon, lat]) => proj(lon, lat));
    const cx = pts.reduce((a, p) => a + p[0], 0) / pts.length;
    const cy = pts.reduce((a, p) => a + p[1], 0) / pts.length;
    const hit = [...grid.entries()].some(([jj, list]) =>
      list.some((ii) => inRing(pts, [C + (ii - n) * gap, C + (jj - n) * gap])),
    );
    if (!hit) {
      const ii = Math.round((cx - C) / gap) + n;
      const jj = Math.round((cy - C) / gap) + n;
      const taken = grid.get(jj)?.includes(ii);
      if (taken) {
        extra.push(`M${fmt(cx)} ${fmt(cy)}h0`);
      } else {
        if (!grid.has(jj)) grid.set(jj, []);
        grid.get(jj).push(ii);
        grid.get(jj).sort((a, b) => a - b);
      }
      count += 1;
    }
  }
  const sorted = new Map([...grid.entries()].sort((a, b) => a[0] - b[0]));
  return {
    scale: s,
    count,
    gap,
    dots: gridPath(sorted, C - n * gap, C - n * gap, gap) + extra.join(''),
    outline: geometryPath(geometry, proj, 0.7),
    pin: proj(pin[0], pin[1]).map(r1),
  };
}

const kuwait10 = by(countries10, 'Kuwait');
const kuwaitLens = lens({ geometry: kuwait10.geometry, pin: [48.0758, 29.3375], fill: 80, gap: 8.5 });

const osm = JSON.parse(readFileSync(osmPath, 'utf8'));
const city = osm.features[0];
if (city.properties.osm_id !== 7902476) throw new Error(`Unexpected OSM feature ${city.properties.osm_id}`);
const cityLens = lens({ geometry: city.geometry, pin: [77.5946, 12.9716], fill: 82, gap: 8.5 });

const ts = `/*
 * Generated once; do not edit by hand.
 *
 * Main map: Natural Earth via world-atlas 2.0.2 (land-50m and countries-50m to place the dots,
 * countries-110m for the India and Saudi outlines, countries-50m for Kuwait's).
 * Region ${WEST}°E to ${EAST}°E, ${latLabel(SOUTH)} to ${latLabel(NORTH)}, plain equirectangular, ${WIDTH} viewBox units wide.
 * A dot every ${STEP}°: ${counts.india} in India, ${counts.saudi} in Saudi Arabia, ${counts.kuwait} in Kuwait. No other land is drawn.
 *
 * India is drawn with its official boundary (all of Jammu and Kashmir and Ladakh). Natural Earth uses
 * the line of control there, so that stretch of the outline was replaced by hand at map scale.
 *
 * Lenses: each place drawn large in its own ${LENS} × ${LENS} square (the lens circle is centred, radius ${C}),
 * true to shape at its latitude. Kuwait from Natural Earth countries-10m (${kuwaitLens.count} dots). Bengaluru
 * from the OpenStreetMap city boundary (relation 7902476, Bruhat Bengaluru Mahanagara Palike;
 * © OpenStreetMap contributors, ODbL) via Nominatim (${cityLens.count} dots).
 *
 * Dots are zero-length subpaths ("M x y h0"): stroke them with a round linecap and the stroke width
 * becomes the dot diameter. One <path> per layer, however many dots.
 */

export const MAP_VIEWBOX = { width: ${WIDTH}, height: ${HEIGHT} } as const;

const UNITS_PER_DEGREE = ${WIDTH} / ${EAST - WEST};

/** Longitude and latitude in degrees to main-map viewBox units. */
export function project(lon: number, lat: number): [number, number] {
  return [(lon - ${WEST}) * UNITS_PER_DEGREE, (${NORTH} - lat) * UNITS_PER_DEGREE];
}

export type CountryKey = 'india' | 'kuwait' | 'saudi';

/** Dots inside each country, kept apart so each can take its own colour. */
export const COUNTRY_DOTS: Record<CountryKey, string> = {
  india:
    '${dots.india}',
  kuwait: '${dots.kuwait}',
  saudi:
    '${dots.saudi}',
};

/** Country outlines as closed SVG paths. */
export const COUNTRY_OUTLINES: Record<CountryKey, string> = {
  india:
    '${outlines.india}',
  kuwait: '${outlines.kuwait}',
  saudi:
    '${outlines.saudi}',
};

export type LensShape = {
  /** Dot grid, in lens units (a ${LENS} × ${LENS} square). */
  dots: string;
  /** Distance between neighbouring dots, in lens units. */
  gap: number;
  outline: string;
  /** The pin, in lens units. */
  pin: readonly [number, number];
};

/** Side of the square the lens shapes are drawn in; the lens circle is centred, radius half of it. */
export const LENS_SIZE = ${LENS};

/** Kuwait, mainland with Kuwait Bay, Bubiyan, Warbah and Failaka. Pin: Salmiya. */
export const KUWAIT_LENS: LensShape = {
  dots:
    '${kuwaitLens.dots}',
  gap: ${kuwaitLens.gap},
  outline:
    '${kuwaitLens.outline}',
  pin: [${kuwaitLens.pin.join(', ')}],
};

/** Bengaluru city (the BBMP boundary). Pin: the city centre. */
export const CITY_LENS: LensShape = {
  dots:
    '${cityLens.dots}',
  gap: ${cityLens.gap},
  outline:
    '${cityLens.outline}',
  pin: [${cityLens.pin.join(', ')}],
};
`;

writeFileSync(out, ts);
console.log({ counts, height: HEIGHT, gap: GAP, bytes: Buffer.byteLength(ts) });
console.log('dot path lengths', Object.fromEntries(Object.entries(dots).map(([k, v]) => [k, v.length])));
console.log('outline lengths', Object.fromEntries(Object.entries(outlines).map(([k, v]) => [k, v.length])));
console.log('kuwait lens', { count: kuwaitLens.count, scale: kuwaitLens.scale.toFixed(1), dots: kuwaitLens.dots.length, outline: kuwaitLens.outline.length, pin: kuwaitLens.pin });
console.log('city lens', { count: cityLens.count, scale: cityLens.scale.toFixed(1), dots: cityLens.dots.length, outline: cityLens.outline.length, pin: cityLens.pin });
console.log('places', {
  bangalore: project(77.5946, 12.9716).map(r1),
  udupi: project(74.7421, 13.3409).map(r1),
  salmiya: project(48.0758, 29.3375).map(r1),
  riyadh: project(46.6753, 24.7136).map(r1),
});
