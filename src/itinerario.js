import callesColumna from './lineas-demo.json';
import recorridos from './recorridos-calles.json';
import { repertorio } from './repertorio';

export const segundosResumen = 20;
export const limitesMapa = [[-4.385, 37.528], [-4.33, 37.582]];

function minutos(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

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

function datosColumna() {
  const callesMedidas = callesColumna.map(calle => medir(calle.puntos));
  const puntos = callesColumna.flatMap((calle, index) => index ? calle.puntos.slice(1) : calle.puntos);
  const marcas = repertorio.map(([lugar, pieza, calle, fraccion]) => ({
    lugar, pieza,
    distancia: callesMedidas.slice(0, calle).reduce((total, tramo) => total + tramo.distancia, 0)
      + fraccion * callesMedidas[calle].distancia,
  }));
  return { puntos, marcas, nombres: callesColumna.filter(calle => !calle.enlace).map(calle => calle.nombre) };
}

export function crearItinerario({ id, salida, recogida }) {
  const musical = id === 'columna';
  const datos = musical ? datosColumna() : recorridos[id];
  const ruta = medir(datos.puntos);
  const inicio = minutos(salida);
  const duracion = recogida ? (minutos(recogida) - inicio + 1440) % 1440 : 60;
  const pausaLavatorio = musical ? 15 : 0;
  const pausaRecogida = musical ? 5 : 0;
  const marcas = musical ? datos.marcas : datos.nombres
    .map((lugar, index) => ({ lugar, distancia: ruta.acumuladas[datos.indices[index]] }))
    .filter((etapa, index, marcas) => index === 0 || etapa.distancia > marcas[index - 1].distancia);

  if (!musical && marcas.at(-1).distancia < ruta.distancia) {
    marcas.push({ lugar: datos.nombres.at(-1), distancia: ruta.distancia });
  }

  const etapas = marcas.map((etapa, index) => {
    const minuto = etapa.distancia / ruta.distancia * (duracion - pausaLavatorio - pausaRecogida)
      + (index > 8 ? pausaLavatorio : 0);
    return { ...etapa, minuto, salida: minuto + (index === 8 ? pausaLavatorio : 0), coord: coordenada(ruta, etapa.distancia) };
  });
  const tramos = etapas.slice(0, -1).map((etapa, index) => {
    const siguiente = etapas[index + 1];
    const intermedios = ruta.puntos.filter((_, vertice) => {
      const distancia = ruta.acumuladas[vertice];
      return distancia > etapa.distancia && distancia < siguiente.distancia;
    });
    return medir([etapa.coord, ...intermedios, siguiente.coord]);
  });
  const longitudes = ruta.puntos.map(punto => punto[0]);
  const latitudes = ruta.puntos.map(punto => punto[1]);

  function etapaEn(minuto) {
    return etapas.findLastIndex(etapa => minuto >= etapa.minuto);
  }

  return {
    etapas, tramos, duracion, etapaEn, musical,
    limites: [[Math.min(...longitudes), Math.min(...latitudes)], [Math.max(...longitudes), Math.max(...latitudes)]],
    callejero: datos.nombres,
    distanciaKm: (ruta.distancia * 111.195).toLocaleString('es-ES', { maximumFractionDigits: 1 }),
    hora(minuto) {
      if (!recogida) return `${Math.round(minuto / duracion * 100)} %`;
      const total = inicio + Math.floor(minuto);
      return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
    },
    posicionEn(minuto, index = etapaEn(minuto)) {
      const etapa = etapas[index];
      const tramo = tramos[index];
      if (minuto <= etapa.salida || !tramo) return etapa.coord;
      const fraccion = (minuto - etapa.salida) / (etapas[index + 1].minuto - etapa.salida);
      return coordenada(tramo, fraccion * tramo.distancia);
    },
  };
}

