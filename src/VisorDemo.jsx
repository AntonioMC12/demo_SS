import React, { useEffect, useMemo, useRef } from 'react';
import '../packages/visor-itinerario/src/index.js';
import { mapaDonaMencia } from './mapaDonaMencia.js';

const puntosColumna = new Set([0, 8, 13, 19, 23]);
const mapaMusical = { ...mapaDonaMencia, leyenda: 'Ruta musical' };

export default function VisorDemo({ visor, itinerario, tema, reproduccion, onSelect, onSummary, children }) {
  const callbacks = useRef(null);
  callbacks.current = { onSelect, onSummary };
  const { etapas, musical, fraccionEn, trazado } = itinerario;
  const marcas = useMemo(() => etapas.map((etapa, index) => ({
    nombre: etapa.pieza ?? etapa.lugar,
    fraccion: fraccionEn(etapa),
    referencia: musical ? puntosColumna.has(index)
      : index !== etapas.length - 1 && index % Math.ceil(etapas.length / 5) === 0,
  })), [etapas, musical, fraccionEn]);

  useEffect(() => {
    const elemento = visor.current;
    const seleccionar = evento => callbacks.current.onSelect(evento.detail.index);
    const resumen = evento => callbacks.current.onSummary(evento.detail);
    elemento.addEventListener('etapaseleccionada', seleccionar);
    elemento.addEventListener('resumencambio', resumen);
    return () => {
      elemento.removeEventListener('etapaseleccionada', seleccionar);
      elemento.removeEventListener('resumencambio', resumen);
    };
  }, [visor]);

  useEffect(() => {
    Object.assign(visor.current, { trazado, etapas: marcas, configMapa: musical ? mapaMusical : mapaDonaMencia, tema });
  }, [visor, trazado, marcas, musical, tema]);

  useEffect(() => { visor.current.reproduccion = reproduccion; }, [visor, reproduccion]);

  return <visor-itinerario ref={visor} className="visor-demo" ocultar-lista="">{children}</visor-itinerario>;
}
