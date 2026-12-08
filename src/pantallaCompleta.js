import { useEffect, useRef, useState } from 'react';

export function usePantallaCompleta() {
  const panel = useRef(null);
  const boton = useRef(null);
  const [modo, setModo] = useState(null);

  useEffect(() => {
    function sincronizar() {
      setModo(actual => document.fullscreenElement === panel.current ? 'nativo' : actual === 'nativo' ? null : actual);
    }
    document.addEventListener('fullscreenchange', sincronizar);
    return () => document.removeEventListener('fullscreenchange', sincronizar);
  }, []);

  useEffect(() => {
    if (!modo) return;
    const bloqueados = [];
    for (let rama = panel.current; rama.parentElement && rama !== document.body; rama = rama.parentElement) {
      for (const hermano of rama.parentElement.children) {
        if (hermano === rama || !(hermano instanceof HTMLElement) || hermano.inert) continue;
        hermano.inert = true;
        bloqueados.push(hermano);
      }
    }
    const control = boton.current;
    control?.focus({ preventScroll: true });
    return () => {
      bloqueados.forEach(elemento => { elemento.inert = false; });
      control?.focus({ preventScroll: true });
    };
  }, [modo]);

  async function alternar() {
    if (modo === 'nativo') {
      await document.exitFullscreen().catch(() => {});
    } else if (modo === 'ampliado') {
      setModo(null);
    } else {
      try {
        if (document.fullscreenEnabled && panel.current.requestFullscreen) {
          await panel.current.requestFullscreen();
          return;
        }
      } catch {
        // El visor puede estar integrado en un marco con la pantalla completa desactivada.
      }
      setModo('ampliado');
    }
  }

  function teclas(event) {
    if (!modo) return;
    if (event.key === 'Escape' && modo === 'ampliado') {
      event.preventDefault();
      setModo(null);
    }
    if (event.key !== 'Tab') return;
    const controles = [...panel.current.querySelectorAll('button:not(:disabled), select:not(:disabled), a[href], [tabindex="0"]')]
      .filter(control => control.tabIndex >= 0 && control.getClientRects().length);
    const primero = controles[0];
    const ultimo = controles.at(-1);
    if (event.shiftKey ? event.target === primero : event.target === ultimo) {
      event.preventDefault();
      (event.shiftKey ? ultimo : primero)?.focus();
    }
  }

  return { panel, boton, modo, alternar, teclas };
}
