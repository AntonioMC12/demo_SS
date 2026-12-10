import callesColumna from './lineas-demo.json';
import recorridos from './recorridos-calles.json';
import { repertorio } from './repertorio';
import { coordenada, medir } from '../packages/visor-itinerario/src/geometria.js';

function minutos(hora) {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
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
  function etapaEn(minuto) {
    return etapas.findLastIndex(etapa => minuto >= etapa.minuto);
  }

  return {
    etapas, duracion, etapaEn, musical,
    trazado: { type: 'LineString', coordinates: ruta.puntos },
    fraccionEn: etapa => Math.min(1, etapa.distancia / ruta.distancia),
    tiempoEnResumen(progreso) {
      if (progreso >= 1) return duracion;
      const distancia = progreso * ruta.distancia;
      return progreso * (duracion - pausaLavatorio - pausaRecogida)
        + (musical && distancia > etapas[8].distancia ? pausaLavatorio : 0);
    },
    callejero: datos.nombres,
    distanciaKm: (ruta.distancia / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 }),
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

