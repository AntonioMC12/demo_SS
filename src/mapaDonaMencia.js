const tileNorth = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / 16384))) * 180 / Math.PI;
const tileWest = x => x * 360 / 16384 - 180;
const bounds = [tileWest(7992) + 1e-6, tileNorth(6347) + 1e-6, tileWest(7995) - 1e-6, tileNorth(6344) - 1e-6];
const naturalAreas = ['in', ['get', 'class'], ['literal', ['grass', 'wood', 'forest', 'meadow', 'park', 'cemetery', 'garden']]];
const streets = ['!', ['in', ['get', 'class'], ['literal', ['rail', 'transit', 'aerialway', 'ferry']]]];
const paths = ['in', ['get', 'class'], ['literal', ['path', 'service', 'track']]];
const streetWidth = (pathWidth, street) => [
  'interpolate', ['linear'], ['zoom'],
  14, ['case', paths, 0.6 * pathWidth, 0.6 * street],
  16, ['case', paths, 2.4 * pathWidth, 2.4 * street],
  18, ['case', paths, 8 * pathWidth, 8 * street],
  20, ['case', paths, 20 * pathWidth, 20 * street],
];

const base = new URL(import.meta.env.BASE_URL, location.origin).href;
const creditosMapa = [
  { nombre: '© OpenMapTiles', url: 'https://openmaptiles.org/' },
  { nombre: '© OpenStreetMap', url: 'https://www.openstreetmap.org/copyright' },
];

export const mapaDonaMencia = {
  bearing: 54,
  pitch: 55,
  limites: [[-4.385, 37.528], [-4.33, 37.582]],
  ilustrado: {
    sources: {
      ciudad: {
        type: 'vector',
        tiles: [`${base}cartografia/{z}/{x}/{y}.pbf`],
        minzoom: 14,
        maxzoom: 14,
        bounds,
      },
    },
    capas3D: ['edificios'],
    ocultarEnAereo: ['cimientos', 'edificios'],
    creditos: [{ nombre: '© OpenFreeMap', url: 'https://openfreemap.org/' }, ...creditosMapa],
    layers: [
      { id: 'suelo', type: 'background', paint: { 'background-color': '#202733' } },
      { id: 'zonas-verdes', type: 'fill', source: 'ciudad', 'source-layer': 'landcover', filter: naturalAreas,
        paint: { 'fill-color': '#252f34' } },
      { id: 'parques', type: 'fill', source: 'ciudad', 'source-layer': 'park',
        paint: { 'fill-color': '#253637', 'fill-opacity': 0.63 } },
      { id: 'plazas', type: 'fill', source: 'ciudad', 'source-layer': 'landuse',
        filter: ['in', ['get', 'class'], ['literal', ['pedestrian', 'commercial']]], paint: { 'fill-color': '#2d3340' } },
      { id: 'rio', type: 'fill', source: 'ciudad', 'source-layer': 'water',
        paint: { 'fill-color': '#151f2c', 'fill-outline-color': '#3b4658' } },
      { id: 'calzadas', type: 'line', source: 'ciudad', 'source-layer': 'transportation', filter: streets,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#414857', 'line-width': streetWidth(0.7, 1.65) } },
      { id: 'calles', type: 'line', source: 'ciudad', 'source-layer': 'transportation', filter: streets,
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': ['case', paths, '#363f4b', '#303848'], 'line-width': streetWidth(0.48, 1.28) } },
      { id: 'cimientos', type: 'fill', source: 'ciudad', 'source-layer': 'building',
        filter: ['!=', ['get', 'hide_3d'], true],
        paint: { 'fill-color': '#373b4d', 'fill-outline-color': '#444657' } },
      { id: 'edificios', type: 'fill-extrusion', source: 'ciudad', 'source-layer': 'building',
        filter: ['!=', ['get', 'hide_3d'], true],
        paint: {
          'fill-extrusion-color': [
            'interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 6],
            0, '#4b4e62', 16, '#566074', 38, '#697083', 80, '#7b8294',
          ],
          'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
        } },
    ],
  },
  aereo: {
    etiqueta: 'Aéreo IGN',
    ortofoto: {
      type: 'image',
      url: `${base}cartografia-ign/pnoa.jpg`,
      coordinates: [[-4.382, 37.573], [-4.334, 37.573], [-4.334, 37.536], [-4.382, 37.536]],
    },
    relieve: {
      type: 'raster-dem',
      tiles: [`${base}cartografia-ign/relieve/{z}/{x}/{y}.png`],
      encoding: 'terrarium',
      tileSize: 256,
      minzoom: 14,
      maxzoom: 14,
      bounds,
    },
    edificios: {
      fuente: { type: 'geojson', data: `${base}cartografia-ign/edificios.geojson`, maxzoom: 17 },
      minzoom: 14.4,
      paint: {
        'fill-extrusion-height': ['*', ['get', 'plantas'], 3.1],
        'fill-extrusion-color': [
          'interpolate', ['linear'], ['get', 'plantas'],
          1, '#aba79d', 2, '#c2b9ae', 4, '#a98e80', 6, '#8e7467',
        ],
        'fill-extrusion-opacity': 0.77,
      },
    },
    creditos: [
      { nombre: '© IGN/CNIG · PNOA y MDT05', url: 'https://centrodedescargas.cnig.es/CentroDescargas/' },
      { nombre: '© Catastro', url: 'https://www.catastro.hacienda.gob.es/webinspire/index.html' },
      ...creditosMapa,
    ],
  },
};
