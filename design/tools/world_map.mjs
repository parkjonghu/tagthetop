// Builds design/tools/world-map.json for the Hall of Fame map mockup.
// Needs: npm i world-atlas@2 topojson-client@3 d3-geo@3 i18n-iso-countries@7 (in a scratch folder).
// Run once with 110m (shapes) and once with 50m (pins), then merge: shapes from 110m, pins from 50m.
import fs from 'node:fs';
import { feature } from 'topojson-client';
import { geoPath, geoNaturalEarth1, geoArea, geoCentroid } from 'd3-geo';
import countries from 'i18n-iso-countries';
import { geoMiller } from 'd3-geo-projection';
const res = process.argv[2] || '110m';
const topo = JSON.parse(fs.readFileSync(`node_modules/world-atlas/countries-${res}.json`));
const fc = feature(topo, topo.objects.countries);
fc.features = fc.features.filter((f) => f.properties.name !== 'Antarctica');
const W = 1000, H = 500;
// Miller (rectangular), centred on 160°E so the Americas sit on the right with room; latitudes 58°S to 80°N fill the frame.
const LON = 160;
const proj = geoMiller().rotate([-LON, 0]).fitExtent([[0, 0], [W, H]], { type: 'MultiPoint', coordinates: [[LON - 179.99, -58], [LON + 179.99, 80]] });
const round = (s) => s.replace(/(\d+\.\d)\d+/g, '$1');
const path = geoPath(proj);
const out = [], pins = {};
for (const f of fc.features) {
  const a2 = f.id ? countries.numericToAlpha2(f.id) : null;
  out.push({ cc: a2 || '', d: round(path(f) || '') });
  // pin: centroid of the largest piece
  let geom = f.geometry, best = geom;
  if (geom.type === 'MultiPolygon') { let ba = -1; for (const poly of geom.coordinates) { const g = { type: 'Polygon', coordinates: poly }; const ar = geoArea(g); if (ar > ba) { ba = ar; best = g; } } }
  const p = proj(geoCentroid(best));
  if (a2 && p) pins[a2] = [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10];
}
fs.writeFileSync(`map-${res}.json`, JSON.stringify({ W, H, shapes: out, pins }));
console.log(res, out.length, 'shapes', Object.keys(pins).length, 'pins', JSON.stringify(out.map(x => x.d).join('')).length, 'bytes of path');
