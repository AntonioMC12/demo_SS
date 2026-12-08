import React, { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cofradias } from './cofradias';

export default function SelectorCofradias({ activa, seleccionar }) {
  const lista = useRef(null);
  const inicial = useRef(true);
  const indice = cofradias.findIndex(cofradia => cofradia.id === activa);

  useEffect(() => {
    const pista = lista.current;
    const tarjeta = pista.children[indice];
    const left = tarjeta.offsetLeft - (pista.clientWidth - tarjeta.offsetWidth) / 2;
    const reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
    pista.scrollTo({ left, behavior: inicial.current || reducir ? 'instant' : 'smooth' });
    inicial.current = false;
  }, [indice]);

  function elegir(posicion, enfocar = false) {
    if (!cofradias[posicion]) return;
    seleccionar(cofradias[posicion].id);
    if (enfocar) lista.current.children[posicion].firstElementChild.focus({ preventScroll: true });
  }

  return (
    <section className="cofradias" aria-labelledby="cofradias-title">
      <div className="cofradias-header">
        <h2 id="cofradias-title">Cofradías</h2>
        <div className="cofradias-controls">
          <button type="button" aria-label="Cofradía anterior" disabled={indice === 0} onClick={() => elegir(indice - 1)}><ChevronLeft size={18} /></button>
          <button type="button" aria-label="Cofradía siguiente" disabled={indice === cofradias.length - 1} onClick={() => elegir(indice + 1)}><ChevronRight size={18} /></button>
        </div>
      </div>
      <ul className="cofradias-track" ref={lista}>
        {cofradias.map(({ id, nombre, color, secundario, rutas }, i) => (
          <li key={id} style={{ '--tarjeta': color, '--tarjeta-secundaria': secundario ?? color }}>
            <button type="button" className="cofradia-card" aria-pressed={i === indice} onClick={() => elegir(i)}
              onKeyDown={event => {
                if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
                event.preventDefault();
                elegir(i + (event.key === 'ArrowLeft' ? -1 : 1), true);
              }}>
              <span className="cofradia-swatch" aria-hidden="true" />
              <strong>{nombre}</strong>
              <span>{rutas?.length === 1 ? rutas[0].dia.split(' · ')[0] : rutas ? `${rutas.length} recorridos` : 'Acompañamiento'}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
