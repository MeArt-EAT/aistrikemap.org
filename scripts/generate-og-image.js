#!/usr/bin/env node
/**
 * Generates the social preview image (img/og-image.svg + img/og-image.png, 1200x630)
 * from the real incident data, so counts and dots never go stale.
 *
 * - Land mask: hand-simplified outlines below, drawn as a dot grid (no external geodata).
 * - Incident dots: every counted incident with coordinates, snapped to the grid.
 *   Size = number of incidents, colour = average severity (same colours as the site).
 * - Counts follow index.html: retracted entries and context cases are not counted.
 * - PNG: rendered with an installed Chrome or Edge in headless mode. Social platforms
 *   do not show SVG previews, so the pages reference the PNG.
 *
 * Usage: node scripts/generate-og-image.js [--svg-only] [--check]
 *   --check  lists incident coordinates that are far away from any land dot
 */
'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const BUNDLE = path.join(ROOT, 'data', 'all-incidents-lite.json');
const SVG_OUT = path.join(ROOT, 'img', 'og-image.svg');
const PNG_OUT = path.join(ROOT, 'img', 'og-image.png');

const W = 1200, H = 630;
const MAP = { x: 46, width: 1108, yTop: 138, latTop: 78 };
const PITCH = 8;
const LON0 = 11; // central meridian: the map edge runs through the Bering Strait
const SEVERITY = { 1: '#3498db', 2: '#f39c12', 3: '#e67e22', 4: '#e74c3c', 5: '#ba68c8' };
const FONT = "'Segoe UI', system-ui, -apple-system, Roboto, sans-serif";

/* Simplified coastlines, [lon, lat]. Good enough for an 8 px dot grid. */
const LAND = [
  // North and Central America
  [[-168, 65.5], [-166, 68.5], [-156, 71], [-141, 69.7], [-128, 70], [-115, 68], [-108, 68], [-95, 68.5], [-94, 72], [-85, 69.5], [-81, 69], [-82, 67], [-87, 65], [-93, 62], [-94.5, 59], [-92.5, 57], [-87, 56], [-82.5, 55], [-82, 53], [-80, 51.3], [-79, 52], [-79, 54.5], [-77, 56.5], [-78, 59], [-77.5, 62.4], [-72, 61.7], [-69.5, 59], [-65, 60.3], [-62, 57.5], [-60, 55.5], [-56, 52.5], [-59, 50.3], [-65, 50.2], [-67, 49.3], [-65, 48.5], [-64.5, 47], [-61, 45.5], [-65.5, 43.6], [-66, 45], [-70, 43.6], [-70, 42], [-73.5, 40.4], [-75.3, 38], [-75.8, 35.3], [-81, 31.5], [-79.9, 27], [-80.2, 25.2], [-82, 26.5], [-83, 29], [-85, 29.7], [-89.5, 29.6], [-91, 29.2], [-94.5, 29.2], [-97.3, 27.5], [-97.7, 23.5], [-97, 20.5], [-95.5, 18.7], [-92.5, 18.5], [-91, 19], [-90.3, 21], [-87, 21.5], [-88, 18], [-88.5, 15.9], [-83.3, 15], [-83.5, 11], [-81.5, 9], [-79.5, 9.6], [-77.5, 8.5], [-79, 8.3], [-80.5, 7.4], [-83, 8.3], [-85.8, 10], [-87.7, 13], [-91.5, 14], [-94.5, 16.2], [-99, 16.7], [-105.5, 20], [-105.7, 22.5], [-109.5, 25.8], [-112.5, 29.5], [-114.7, 31.7], [-112, 27.5], [-110, 23], [-112, 25.5], [-115, 29.5], [-117.4, 32.6], [-120.8, 34.4], [-124.2, 40], [-124.7, 43], [-124.3, 46.5], [-124.7, 48.3], [-123.4, 49], [-127.5, 51], [-130.3, 54.5], [-134, 58], [-140, 59.8], [-146, 60.8], [-151, 60], [-154, 58.5], [-158, 56.5], [-163, 54.8], [-160, 57.5], [-157.5, 58.7], [-162, 59], [-165.5, 61.5], [-161, 64], [-165, 64.5]],
  [[-73, 78], [-65, 81], [-45, 82.5], [-25, 82.5], [-18, 80], [-20, 75], [-22, 71], [-28, 68.5], [-38, 65.5], [-43, 60.2], [-49, 61.5], [-53.5, 66], [-53.5, 69.5], [-57, 74], [-67, 76]],
  [[-80, 73.5], [-72, 71], [-62, 66.5], [-66, 62.5], [-74, 64.5], [-73, 68], [-80, 70], [-88, 71.5]],
  [[-117, 73], [-105, 73], [-102, 69.5], [-116, 69]],
  [[-90, 81.5], [-70, 83], [-64, 81.5], [-76, 78], [-88, 77]],
  [[-124, 76.5], [-100, 78], [-96, 75], [-115, 74.5]],
  [[-59, 47.7], [-55.5, 51.5], [-53, 47]],
  [[-84.8, 22], [-80, 23.3], [-74.2, 20.2], [-77.5, 19.8]],
  [[-74.6, 18.2], [-73.4, 20], [-69.8, 19.9], [-68.2, 18.5], [-70.5, 18], [-71.7, 17.6]],
  // South America
  [[-77.5, 8.5], [-75.5, 10.8], [-71.5, 12.3], [-71.5, 10.8], [-67, 10.7], [-62, 10.7], [-60, 8.5], [-57, 6], [-51.5, 4.2], [-50, 0.5], [-48, -1], [-44, -2.4], [-38.4, -3.3], [-35, -5.3], [-34.6, -8], [-38.2, -13], [-38.8, -17.5], [-40.6, -22], [-43, -23.2], [-48.3, -26], [-48.5, -28.7], [-53.5, -34], [-56.5, -35], [-57.5, -38.2], [-62, -39.2], [-65, -41], [-63.6, -42.5], [-67.5, -46], [-66, -48], [-69, -51], [-68.5, -52.4], [-65.2, -54.8], [-68.5, -55.5], [-74, -52.5], [-75.5, -48], [-74, -44], [-73.7, -40], [-73.6, -37], [-71.8, -32], [-70.7, -25], [-70.4, -18.5], [-76.4, -14], [-77.3, -12], [-79.7, -7.5], [-81.3, -4.5], [-80.3, -2.5], [-80, 0.8], [-77.6, 4]],
  // Africa
  [[-17.6, 14.7], [-16.3, 19], [-17, 21], [-13, 27.7], [-9.8, 30], [-7.8, 33.6], [-6, 35.8], [-2, 35.1], [3, 37], [10, 37.4], [11, 34], [15, 32.6], [19.5, 30.6], [22, 33], [29, 31.3], [32.3, 31.4], [33.5, 28], [35.5, 24], [37.2, 21], [37.4, 18.8], [39.5, 15.6], [43, 11.9], [44.5, 10.6], [51.2, 11.9], [50, 8], [47.5, 4], [45.6, 2], [42, -1.4], [39.6, -5], [39.6, -7], [40.5, -10.8], [40.6, -15], [36, -18.8], [35, -22], [35.5, -24], [32.9, -26], [32.6, -28.5], [31.2, -30], [28, -33.1], [22, -34.4], [18.2, -34.4], [17, -29.5], [14.4, -22.5], [11.8, -17.5], [13.4, -12], [13, -8.8], [12.1, -6], [8.8, -0.8], [9.4, 3.6], [7, 4.4], [4.3, 6.2], [-2, 4.8], [-7.6, 4.4], [-11.2, 6.4], [-13.5, 8.5], [-16.9, 12.4]],
  [[49.3, -12], [50.4, -15.5], [47, -25], [44, -25], [43.3, -22], [44.4, -16.2]],
  // Eurasia
  [[-9, 37], [-9.6, 39], [-9, 43.3], [-1.8, 43.5], [-1.3, 46], [-4.7, 48.4], [-1.5, 48.8], [1.6, 50.4], [4, 52.4], [7, 53.6], [8.2, 55.5], [8, 57], [10.6, 57.7], [12.7, 56], [12.7, 55], [10.9, 54.2], [14.3, 54.1], [18.5, 54.9], [20.9, 55.3], [21, 57], [23.6, 57.4], [23.5, 59.4], [28, 59.7], [30, 60.1], [22.9, 59.8], [21.2, 61], [21.3, 63], [25, 65], [24, 65.8], [22, 65.5], [17.5, 62], [18.9, 60], [18.6, 59], [16.7, 57], [14.4, 55.4], [12.7, 55.5], [11, 59], [8, 57.9], [5.3, 59], [5, 62], [12, 66], [16, 69], [25.5, 71], [31, 70], [41, 67], [40, 66], [33, 66.6], [38, 64], [43.5, 66], [44, 68.5], [54, 68.5], [60, 69.5], [68, 69], [67, 73], [73, 73], [80, 73.5], [87, 75], [104, 77.6], [113, 74], [128, 73], [140, 72.5], [160, 70], [170, 69.5], [180, 69], [180, 65.2], [178, 64.5], [179, 62.5], [170, 60], [163.5, 60], [163, 56.2], [157, 51.2], [156, 57], [163.5, 62.5], [155, 59.4], [143, 59.2], [135.5, 54.7], [141, 53], [140.5, 48], [135, 43.2], [130.7, 42.2], [127.8, 39.5], [129.6, 36], [129, 35], [126.3, 34.3], [126.2, 37.5], [125, 39.6], [121.2, 38.8], [121.5, 40.8], [117.8, 39], [119, 37.3], [122.4, 37.2], [119.6, 35], [122, 31.6], [122.2, 29], [119.6, 25.5], [116.6, 22.8], [113.6, 22], [110.5, 21.2], [108, 21.6], [106.2, 19], [109, 15.5], [109.4, 12], [106.9, 10.3], [105, 8.6], [104.6, 10.4], [102.5, 12], [101, 13.3], [100, 13.3], [99.4, 10.5], [100.6, 7], [103.5, 4], [104.2, 1.2], [101.2, 2.7], [100.1, 6.3], [98.2, 8], [98.5, 12], [97.6, 16.5], [95.3, 15.8], [94.3, 18], [91.8, 22.2], [88.5, 21.6], [86.8, 20.4], [82.4, 16.5], [80.4, 13.5], [79.9, 10.3], [77.5, 8], [76, 10], [73.8, 15], [72.6, 19], [72.6, 21.5], [70.5, 20.7], [68.8, 22.4], [66.6, 24.7], [61.5, 25.1], [57, 25.6], [56.5, 27.1], [51.5, 27.8], [48.8, 30.3], [48.2, 29.3], [50.3, 26.4], [51.7, 25.3], [51.5, 24.3], [54.5, 24.4], [56.4, 26.3], [56.7, 24.3], [59.8, 22.5], [57.8, 19], [55, 17], [52, 15.6], [45, 12.7], [43.2, 12.7], [42.6, 16.5], [38.9, 21.5], [35, 28], [34.2, 31.3], [35.6, 35], [35.8, 36.7], [30.6, 36.4], [27.2, 37], [26, 39.5], [28.5, 41.3], [35, 42.2], [41.4, 41.4], [38, 44.6], [39, 47.2], [35, 46.3], [36.5, 45.2], [33.5, 44.5], [33, 46.2], [30.6, 46.2], [28.7, 44], [28, 42], [26, 40.7], [23.5, 40.3], [24.2, 38], [22.8, 36.4], [21.2, 38.2], [19.2, 41.5], [15, 44.2], [13.4, 45.6], [12.4, 45.2], [13.7, 43], [18.5, 40], [16.8, 39.8], [16, 37.9], [15.4, 40], [12.2, 41.6], [10.2, 43.8], [7.5, 43.6], [3.2, 43.1], [3.3, 41.7], [-0.1, 39.5], [-2, 36.6], [-5.5, 36]],
  [[-180, 69], [-175, 67.6], [-169.8, 66.1], [-173, 64.2], [-180, 65.2]], // Chukotka east of 180
  // Islands
  [[-5.6, 50], [1.4, 51], [1.8, 52.7], [0.2, 53.5], [-1.3, 55], [-1.8, 57.6], [-3, 58.7], [-5.3, 58.6], [-6, 56.5], [-4.8, 54.8], [-3.1, 54], [-4.7, 53.3], [-5.3, 51.8], [-3, 51.4]],
  [[-10.2, 51.5], [-6, 52], [-5.6, 54.6], [-7.5, 55.4], [-10.2, 54.2]],
  [[-24.3, 65.5], [-22.6, 63.8], [-18.8, 63.3], [-13.5, 65], [-16, 66.6]],
  [[11, 79], [17, 76.7], [27, 80], [15, 80]],
  [[52, 71], [57, 70.7], [68, 76.7], [60, 76]],
  [[12.4, 38.1], [15.6, 38.3], [15.1, 36.6]],
  [[8.2, 38.9], [9.8, 39.1], [9.6, 43], [8.5, 42]],
  [[32.2, 34.7], [34.2, 35], [34.4, 35.7], [32.6, 35.3]],
  [[23.4, 35.2], [26.3, 35], [25, 35.6]],
  [[79.7, 8], [80.1, 5.9], [81.9, 7.3], [80.3, 9.8]],
  [[130.8, 34], [135.8, 33.4], [138.8, 34.5], [140.9, 35.6], [142.1, 39.5], [141.3, 41.6], [139.8, 39.2], [136.8, 37.4], [133, 35.7]],
  [[132, 33.8], [134.6, 34.3], [133.4, 32.8]],
  [[139.8, 41.6], [145.6, 43.3], [141.8, 45.6]],
  [[129.6, 31.1], [131.6, 31.3], [132, 33.4], [129.6, 33.5]],
  [[142, 46], [143.7, 50], [142.5, 54.2]],
  [[120, 23], [120.9, 21.9], [122.1, 25], [121.2, 25.3]],
  [[108.6, 19], [110.5, 18.3], [111.1, 20]],
  [[119.8, 16], [120.4, 13.7], [124.2, 12.6], [122.3, 18.6], [120.5, 18.5]],
  [[122.5, 10], [125.4, 10], [125.4, 12.5], [122, 12]],
  [[121.9, 7], [125.5, 5.7], [126.6, 8.5], [125, 9.8]],
  [[108.9, 1.5], [110.2, -3], [114.5, -4.1], [116.4, -3.5], [117.9, 1], [119.2, 5], [116.8, 7.1], [113, 3.3]],
  [[95.2, 5.7], [98.6, 3.9], [104, -1], [106.1, -3], [105.9, -5.9], [102, -4.1], [98.6, 1.5]],
  [[105.1, -6.4], [108.5, -6.4], [114.6, -7.5], [115.8, -8.6], [108, -8]],
  [[118.8, -3], [120.5, -5.7], [121.7, -2], [125.2, 1.6], [120.4, 0.9]],
  [[131, -0.6], [134, -0.7], [138, -1.5], [145, -4.3], [147.8, -6], [150.9, -10.5], [146, -9.4], [143, -9.3], [138, -8.4], [138, -5.5], [133, -4]],
  // Oceania
  [[113.4, -22.5], [113.4, -26.5], [115.4, -32], [115, -34.4], [118, -35.2], [123.5, -34], [131, -31.6], [135.5, -34.9], [138, -33], [138.4, -35.7], [140.5, -38.1], [146.4, -39.2], [150.1, -37.4], [151.6, -33.5], [153.4, -30], [153.7, -26], [149.3, -20.5], [146.2, -18.8], [145.6, -15], [142.5, -10.7], [141, -16], [139.5, -17.6], [135.5, -15], [136.9, -12.1], [132, -11.2], [130.4, -12.2], [129.3, -15], [125, -14.2], [122, -18]],
  [[144.5, -40.7], [148.5, -40.8], [147, -43.8]],
  [[172.6, -34.4], [175.4, -36.4], [178.7, -37.7], [175.4, -41.8], [173.8, -39.3], [174.4, -37]],
  [[172.6, -40.4], [174.5, -41.6], [172.9, -43.8], [170.8, -46], [168.5, -46.8], [166.3, -46]]
];
const WATER = [
  [[47.5, 45.5], [53, 46.8], [53, 42], [54, 37.2], [49.5, 37.6], [50, 40.5], [47.7, 43]] // Caspian Sea
];

/* Natural Earth projection (Patterson). For a fixed latitude x is linear in longitude. */
const rad = d => d * Math.PI / 180;
const kx = p => { const p2 = p * p, p4 = p2 * p2; return 0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4)); };
const ky = p => { const p2 = p * p, p4 = p2 * p2; return p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4))); };
const SCALE = MAP.width / (2 * Math.PI * 0.8707);
const CX = MAP.x + MAP.width / 2;
const Y0 = MAP.yTop + SCALE * ky(rad(MAP.latTop));
const wrap = lon => (lon > 180 ? lon - 360 : lon < -180 ? lon + 360 : lon);
const project = (lon, lat) => [CX + SCALE * rad(wrap(lon - LON0)) * kx(rad(lat)), Y0 - SCALE * ky(rad(lat))];
function latOfY(y) {
  let lo = -90, hi = 90;
  for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (Y0 - SCALE * ky(rad(mid)) > y) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}
function inside(poly, lon, lat) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}
const isLand = (lon, lat) => LAND.some(p => inside(p, lon, lat)) && !WATER.some(p => inside(p, lon, lat));

function landGrid() {
  const dots = [], step = PITCH * Math.sqrt(3) / 2;
  let row = 0;
  for (let y = MAP.yTop; y < Y0 + SCALE * ky(rad(56)); y += step, row++) {
    const lat = latOfY(y), k = SCALE * kx(rad(lat));
    for (let x = MAP.x + (row % 2 ? PITCH / 2 : 0); x <= MAP.x + MAP.width; x += PITCH) {
      const lon = (x - CX) / k * 180 / Math.PI;
      if (Math.abs(lon) <= 180 && isLand(wrap(lon + LON0), lat)) dots.push([x, y]);
    }
  }
  return dots;
}

function load() {
  const raw = JSON.parse(fs.readFileSync(BUNDLE, 'utf8'));
  const all = Array.isArray(raw) ? raw : (raw.incidents || Object.values(raw)[0]);
  const counted = all.filter(i => !i['asm:retracted'] && i['asm:scope'] !== 'context');
  // Same rule as renderIncidentCounter() in index.html: GLOBAL and EU are pseudo-codes.
  const countries = new Set(), points = [];
  for (const i of counted) {
    const loc = i.location || {}, geo = loc.geo || {};
    const cc = String((loc.address && loc.address.addressCountry) || '').trim().toUpperCase();
    if (cc ? (cc !== 'GLOBAL' && cc !== 'EU') : loc.name) countries.add(cc || loc.name.split(',').pop().trim());
    if (typeof geo.latitude === 'number' && typeof geo.longitude === 'number') points.push({ lon: geo.longitude, lat: geo.latitude, sev: i['asm:severity'] || 3, id: i['@id'] });
  }
  return { count: counted.length, countries: countries.size, points };
}

function main() {
  const svgOnly = process.argv.includes('--svg-only'), check = process.argv.includes('--check');
  const data = load(), land = landGrid();
  const cells = new Map(), far = [];
  for (const p of data.points) {
    const [x, y] = project(p.lon, p.lat);
    let best = null, bd = Infinity;
    for (const d of land) { const q = (d[0] - x) ** 2 + (d[1] - y) ** 2; if (q < bd) { bd = q; best = d; } }
    const isFar = Math.sqrt(bd) > PITCH * 1.6;
    if (isFar) far.push([p.id, p.lon, p.lat, Math.sqrt(bd).toFixed(0)]);
    const at = isFar ? [x, y] : best, key = at.map(v => v.toFixed(1)).join(',');
    const c = cells.get(key) || { x: at[0], y: at[1], n: 0, s: 0 };
    c.n++; c.s += p.sev; cells.set(key, c);
  }
  if (check) {
    console.log(`${data.points.length} points, ${far.length} without land dot nearby`);
    far.slice(0, 40).forEach(f => console.log('  ' + f.join('  ')));
  }
  const f1 = v => v.toFixed(1).replace(/\.0$/, '');
  const landPath = land.map(d => `M${f1(d[0])} ${f1(d[1])}h0`).join('');
  const hot = [...cells.values()].sort((a, b) => b.n - a.n);
  const circles = hot.map(c => {
    const r = Math.min(13, 2.1 + 1.05 * Math.sqrt(c.n)), col = SEVERITY[Math.max(1, Math.min(5, Math.round(c.s / c.n)))];
    return `<circle cx="${f1(c.x)}" cy="${f1(c.y)}" r="${f1(r)}" fill="${col}" fill-opacity="${c.n > 12 ? 0.82 : 0.92}"/>`;
  });
  const fmt = n => n.toLocaleString('en-US');
  const stat = (y, value, label) => `<text x="60" y="${y}" font-size="46" font-weight="700" fill="#f0f0f0">${value}</text><text x="62" y="${y + 26}" font-size="20" fill="#b8bccb">${label}</text>`;
  const legend = [1, 2, 3, 4, 5].map((s, i) => `<circle cx="${1004 + i * 34}" cy="590" r="6.5" fill="${SEVERITY[s]}"/><text x="${1014 + i * 34}" y="596" font-size="16" fill="#b8bccb">${s}</text>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <!-- Generated by scripts/generate-og-image.js - do not edit by hand -->
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1c2442"/><stop offset="1" stop-color="#14142a"/></linearGradient>
    <filter id="glow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="5"/></filter>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  <path d="${landPath}" stroke="#46557f" stroke-width="3.6" stroke-linecap="round" fill="none"/>
  <g filter="url(#glow)" opacity="0.55">${circles.slice(0, 90).join('')}</g>
  <g>${circles.join('')}</g>
  <g font-family="${FONT}">
    <text x="57" y="86" font-size="66" font-weight="800" letter-spacing="-1.5"><tspan fill="#f06070">AI</tspan><tspan fill="#f0f0f0">StrikeMap</tspan></text>
    <text x="60" y="122" font-size="24" fill="#cfd3e0">Mapping AI-related human rights incidents worldwide</text>
    <text x="1140" y="84" font-size="24" font-weight="600" fill="#4fc3f7" text-anchor="end">aistrikemap.org</text>
    ${stat(420, fmt(data.count), 'documented incidents')}
    ${stat(506, fmt(data.countries), 'countries')}
    <text x="990" y="596" font-size="16" fill="#b8bccb" text-anchor="end">Average severity</text>${legend}
  </g>
  <rect y="${H - 6}" width="${W}" height="6" fill="#f06070"/>
</svg>
`;
  fs.writeFileSync(SVG_OUT, svg);
  console.log(`img/og-image.svg: ${fmt(data.count)} incidents, ${data.countries} countries, ${land.length} land dots, ${cells.size} incident dots, ${(svg.length / 1024).toFixed(0)} KB`);
  if (svgOnly) return;

  const browser = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  ].find(p => fs.existsSync(p));
  if (!browser) { console.error('No Chrome/Edge found: PNG not updated.'); process.exit(1); }
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'og-image-'));
  try {
    execFileSync(browser, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run', '--force-device-scale-factor=1',
      `--user-data-dir=${profile}`, `--window-size=${W},${H}`, `--screenshot=${PNG_OUT}`, 'file:///' + SVG_OUT.replace(/\\/g, '/')], { stdio: 'ignore', timeout: 60000 });
  } finally {
    try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch (e) { /* temp folder, cleaned by the OS */ }
  }
  const png = fs.readFileSync(PNG_OUT);
  console.log(`img/og-image.png: ${png.readUInt32BE(16)}x${png.readUInt32BE(20)}, ${(png.length / 1024).toFixed(0)} KB`);
}

main();
