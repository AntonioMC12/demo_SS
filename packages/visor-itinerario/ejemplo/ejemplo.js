import '../dist/visor-itinerario.js';

const visor = document.querySelector('visor-itinerario');
const coordenadasDePrueba = [
  [-4.46965, 37.58735], [-4.46961, 37.58739], [-4.46937, 37.58766], [-4.46826, 37.58810],
  [-4.46842, 37.58873], [-4.46759, 37.58904],
];

visor.trazado = { type: 'LineString', coordinates: coordenadasDePrueba };
visor.etapas = [
  { nombre: 'Salida de prueba', vertice: 0 },
  { nombre: 'Tramo central de prueba', fraccion: 0.5 },
  { nombre: 'Llegada de prueba', vertice: 5 },
];
visor.tema = { acento: '#92dac8', realce: '#e0fff3', fondo: '#25333b' };
visor.configMapa = {
  ilustrado: {
    sources: {
      calles: {
        type: 'geojson',
        data: {
          type: 'MultiLineString',
          coordinates: [
            [[-4.4706, 37.5870], [-4.46937, 37.58766], [-4.46826, 37.58810], [-4.4664, 37.58832]],
            [[-4.4707, 37.5886], [-4.46942, 37.58895], [-4.46842, 37.58873], [-4.46759, 37.58904]],
            [[-4.4700, 37.5894], [-4.46942, 37.58895], [-4.46937, 37.58766], [-4.46965, 37.58735]],
          ],
        },
      },
    },
    layers: [{ id: 'calles-prueba', source: 'calles', type: 'line', paint: { 'line-color': '#516170', 'line-width': 14 } }],
    creditos: [{ nombre: 'Cartografía ficticia de prueba' }],
  },
};
