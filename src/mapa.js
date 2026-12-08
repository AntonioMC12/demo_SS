import { tramos } from './itinerario';

const tileNorth = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / 16384))) * 180 / Math.PI;
const tileWest = x => x * 360 / 16384 - 180;
const bounds = [tileWest(7992) + 1e-6, tileNorth(6347) + 1e-6, tileWest(7995) - 1e-6, tileNorth(6344) - 1e-6];
const terrain = { source: 'relieve-ign', exaggeration: 1 };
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

export const initialCenter = [-4.35775, 37.55454];
export const bearing = 54;
export const pitch = 55;
export const routeIds = ['ruta-tramo'];

export function setMapLayers(map, aerial, is3D) {
  const visibility = (id, visible) => map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none');
  visibility('pnoa', aerial);
  visibility('catastro-3d', aerial && is3D);
  visibility('cimientos', !aerial);
  visibility('edificios', !aerial && is3D);
  for (const id of ['ruta-halo', 'ruta-borde', 'ruta-visible', 'ruta-activa']) visibility(id, !aerial || !is3D);
  const hasTerrain = Boolean(map.getTerrain());
  if (hasTerrain !== (aerial && is3D)) map.setTerrain(aerial && is3D ? terrain : null);
}

export function mapStyle(aerial) {
  const assetBase = new URL(import.meta.env.BASE_URL, location.origin).href;
  return {
    version: 8,
    ...(aerial ? { terrain } : {}),
    light: { anchor: 'viewport', color: '#c6d1e8', intensity: 0.49, position: [1.5, 245, 45] },
    sources: {
      ciudad: {
        type: 'vector',
        tiles: [`${assetBase}cartografia/{z}/{x}/{y}.pbf`],
        minzoom: 14,
        maxzoom: 14,
        bounds,
      },
      'relieve-ign': {
        type: 'raster-dem',
        tiles: [`${assetBase}cartografia-ign/relieve/{z}/{x}/{y}.png`],
        encoding: 'terrarium',
        tileSize: 256,
        minzoom: 14,
        maxzoom: 14,
        bounds,
      },
      'ortofoto-ign': {
        type: 'image',
        url: `${assetBase}cartografia-ign/pnoa.jpg`,
        coordinates: [[-4.382, 37.573], [-4.334, 37.573], [-4.334, 37.536], [-4.382, 37.536]],
      },
      'edificios-catastro': {
        type: 'geojson',
        data: `${assetBase}cartografia-ign/edificios.geojson`,
        maxzoom: 17,
      },
      ruta: {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: tramos.map(({ puntos }, index) => ({
            type: 'Feature',
            properties: { index },
            geometry: { type: 'LineString', coordinates: puntos },
          })),
        },
      },
    },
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
        layout: { visibility: aerial ? 'none' : 'visible' },
        paint: { 'fill-color': '#373b4d', 'fill-outline-color': '#444657' } },
      { id: 'edificios', type: 'fill-extrusion', source: 'ciudad', 'source-layer': 'building',
        filter: ['!=', ['get', 'hide_3d'], true],
        layout: { visibility: aerial ? 'none' : 'visible' },
        paint: {
          'fill-extrusion-color': [
            'interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 6],
            0, '#4b4e62', 16, '#566074', 38, '#697083', 80, '#7b8294',
          ],
          'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6],
          'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
        } },
      { id: 'pnoa', type: 'raster', source: 'ortofoto-ign',
        layout: { visibility: aerial ? 'visible' : 'none' },
        paint: { 'raster-saturation': -0.22, 'raster-brightness-max': 0.88, 'raster-fade-duration': 0 } },
      { id: 'catastro-3d', type: 'fill-extrusion', source: 'edificios-catastro', minzoom: 14.4,
        layout: { visibility: aerial ? 'visible' : 'none' },
        paint: {
          'fill-extrusion-height': ['*', ['get', 'plantas'], 3.1],
          'fill-extrusion-color': [
            'interpolate', ['linear'], ['get', 'plantas'],
            1, '#aba79d', 2, '#c2b9ae', 4, '#a98e80', 6, '#8e7467',
          ],
          'fill-extrusion-opacity': 0.77,
        } },
      { id: 'ruta-halo', type: 'line', source: 'ruta', layout: { 'line-cap': 'round', 'line-join': 'round', visibility: aerial ? 'none' : 'visible' },
        paint: { 'line-color': '#ffbd54', 'line-width': 21, 'line-opacity': 0.39, 'line-blur': 10 } },
      { id: 'ruta-borde', type: 'line', source: 'ruta', layout: { 'line-cap': 'round', 'line-join': 'round', visibility: aerial ? 'none' : 'visible' },
        paint: { 'line-color': '#413021', 'line-width': 8 } },
      { id: 'ruta-visible', type: 'line', source: 'ruta', layout: { 'line-cap': 'round', 'line-join': 'round', visibility: aerial ? 'none' : 'visible' },
        paint: { 'line-color': '#ffc570', 'line-width': 4.5 } },
      { id: 'ruta-activa', type: 'line', source: 'ruta', filter: ['==', ['get', 'index'], 0],
        layout: { 'line-cap': 'round', 'line-join': 'round', visibility: aerial ? 'none' : 'visible' },
        paint: { 'line-color': '#ffdea3', 'line-width': 5.5 } },
      { id: routeIds[0], type: 'line', source: 'ruta', layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#ffe1a0', 'line-width': 24, 'line-opacity': 0 } },
    ],
  };
}

