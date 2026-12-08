import calles from './lineas-demo.json';
import { repertorio } from './repertorio';

const inicio = 20 * 60;
export const duracion = 270;
export const segundosResumen = 20;
export const limitesMapa = [[-4.385, 37.528], [-4.33, 37.582]];
export const callejero = calles.filter(calle => !calle.enlace).map(calle => calle.nombre);
export const programa = 'https://www.menciaecoturismo.es/wp-content/uploads/2026/03/Programa-Semana-Santa-Dona-Mencia-2026-BR_compressed.pdf#page=10';

function medir(puntos) {
  let distancia = 0;
  const acumuladas = puntos.map(([lon, lat], index) => {
    if (index) {
      const [prevLon, prevLat] = puntos[index - 1];
      distancia += Math.hypot((lon - prevLon) * Math.cos(lat * Math.PI / 180), lat - prevLat);
    }
    return distancia;
  });
  return { puntos, acumuladas, distancia };
}

function coordenada(tramo, objetivo) {
  const { puntos, acumuladas, distancia } = tramo;
  if (objetivo <= 0) return puntos[0];
  if (objetivo >= distancia) return puntos.at(-1);
  const siguiente = acumuladas.findIndex(acumulada => acumulada >= objetivo);
  const fraccion = (objetivo - acumuladas[siguiente - 1]) / (acumuladas[siguiente] - acumuladas[siguiente - 1]);
  return puntos[siguiente - 1].map((coord, eje) => coord + (puntos[siguiente][eje] - coord) * fraccion);
}

const callesMedidas = calles.map(calle => medir(calle.puntos));
const rutaCompleta = medir(calles.flatMap((calle, index) => index ? calle.puntos.slice(1) : calle.puntos));
const longitud = rutaCompleta.distancia;
const lavatorio = 8;
const pausaLavatorio = 15;
const pausaRecogida = 5;

const puntosRepertorio = repertorio.map(([lugar, pieza, calle, fraccion]) => {
  const distancia = callesMedidas.slice(0, calle).reduce((total, tramo) => total + tramo.distancia, 0)
    + fraccion * callesMedidas[calle].distancia;
  return { lugar, pieza, distancia, coord: coordenada(rutaCompleta, distancia) };
});

export const etapas = puntosRepertorio.map((etapa, index) => {
  const minuto = etapa.distancia / longitud * (duracion - pausaLavatorio - pausaRecogida)
    + (index > lavatorio ? pausaLavatorio : 0);
  return { ...etapa, minuto, salida: minuto + (index === lavatorio ? pausaLavatorio : 0) };
});

export const tramos = etapas.slice(0, -1).map((etapa, index) => {
  const siguiente = etapas[index + 1];
  const puntosEntreEtapas = rutaCompleta.puntos.filter((_, vertice) => {
    const distancia = rutaCompleta.acumuladas[vertice];
    return distancia > etapa.distancia && distancia < siguiente.distancia;
  });
  return medir([etapa.coord, ...puntosEntreEtapas, siguiente.coord]);
});

export const distanciaKm = (longitud * 111.195).toLocaleString('es-ES', { maximumFractionDigits: 1 });

export function hora(minuto) {
  const total = inicio + Math.floor(minuto);
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

export function etapaEn(minuto) {
  return etapas.findLastIndex(etapa => minuto >= etapa.minuto);
}

export function posicionEn(minuto, index) {
  const etapa = etapas[index];
  const tramo = tramos[index];
  if (minuto <= etapa.salida || !tramo) return etapa.coord;
  const fraccion = (minuto - etapa.salida) / (etapas[index + 1].minuto - etapa.salida);
  return coordenada(tramo, fraccion * tramo.distancia);
}
