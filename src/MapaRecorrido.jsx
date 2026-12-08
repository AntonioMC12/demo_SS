import React, { useEffect, useRef, useState } from 'react';
import { LocateFixed, Minus, Plus, Layers3, Maximize, Minimize, TriangleAlert } from 'lucide-react';
import { LngLat, Map, Marker, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import 'maplibre-gl/dist/maplibre-gl.css';
import { limitesMapa } from './itinerario';
import { bearing, initialCenter, mapStyle, pitch, routeIds, setMapLayers } from './mapa.js';
import { crearRutaAerea } from './rutaAerea.js';
import { fundirCamaras, margenesCentrados, planoCinematico, suavizar } from './camaraCinematica.js';
import { usePantallaCompleta } from './pantallaCompleta.js';

setWorkerUrl(workerUrl);
const puntosColumna = new Set([0, 8, 13, 19, 23]);
const movimientoReducido = matchMedia('(prefers-reduced-motion: reduce)');
const planosGenerales = new WeakMap();

function visibilidadEtapa(progreso, active, { etapas, duracion }) {
  const inicio = etapas[active].minuto;
  const fin = etapas[active + 1]?.minuto ?? duracion;
  if (fin <= inicio) return 1;
  const fase = (progreso * duracion - inicio) / (fin - inicio);
  const aparece = active === 0 ? 1 : suavizar(fase / 0.19);
  return aparece * (1 - suavizar((fase - 0.55) / 0.34));
}

function overview(map, is3D, itinerario) {
  const { clientWidth, clientHeight } = map.getContainer();
  const clave = `${clientWidth}:${clientHeight}:${is3D}`;
  const guardado = planosGenerales.get(map);
  if (guardado?.clave === clave) return guardado.plano;
  const width = Math.min(clientWidth, clientHeight * (is3D ? 1.65 : 1.2));
  const encuadre = itinerario.musical ? null : map.cameraForBounds(itinerario.limites, {
    bearing: is3D ? bearing : 0,
    padding: Math.min(60, width * 0.14),
    maxZoom: 16.6,
  });
  const plano = {
    center: encuadre ? LngLat.convert(encuadre.center).toArray() : initialCenter,
    zoom: encuadre ? encuadre.zoom - (is3D ? 0.3 : 0) : Math.min(16.6, 16.4 + Math.log2(Math.max(320, width) / 760)),
    pitch: is3D ? pitch : 0,
    bearing: is3D ? bearing : 0,
    padding: margenesCentrados,
  };
  planosGenerales.set(map, { clave, plano });
  return plano;
}

export default function Mapa({ active, position, onSelect, camera, progress, running, summary, playback, itinerario, tema }) {
  const { etapas, tramos, musical } = itinerario;
  const container = useRef(null);
  const mapRef = useRef(null);
  const pins = useRef([]);
  const band = useRef(null);
  const selectRef = useRef(onSelect);
  const activeRef = useRef(active);
  const runningRef = useRef(running);
  const entrada = useRef(null);
  const ultimoPlano = useRef(false);
  selectRef.current = onSelect;
  activeRef.current = active;
  runningRef.current = running;
  const [is3D, setIs3D] = useState(true);
  const [aerial, setAerial] = useState(true);
  const aerialRef = useRef(true);
  const view3D = useRef(true);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [following, setFollowing] = useState(true);
  const { panel, boton, modo, alternar, teclas } = usePantallaCompleta();
  const pantallaLabel = modo ? 'Salir de pantalla completa' : 'Ampliar a pantalla completa';

  useEffect(() => {
    let map;
    let rutaAerea;
    try {
      map = new Map({
        container: container.current,
        style: mapStyle(true, tramos, tema),
        center: initialCenter,
        zoom: 16.8,
        pitch,
        bearing,
        maxPitch: 70,
        minZoom: 14,
        maxZoom: 19,
        maxBounds: limitesMapa,
        attributionControl: false,
      });
    } catch {
      setError(true);
      return;
    }

    mapRef.current = map;
    map.jumpTo(overview(map, true, itinerario));

    map.once('load', () => {
      pins.current = etapas.map((etapa, index) => {
        const element = document.createElement('button');
        element.className = 'pin';
        element.type = 'button';
        const titulo = etapa.pieza ?? etapa.lugar;
        element.setAttribute('aria-label', `${musical ? 'Marcha' : 'Punto'} ${index + 1}: ${titulo}`);
        const num = document.createElement('span');
        num.className = 'pin-number';
        num.textContent = String(index + 1).padStart(2, '0');
        const label = document.createElement('span');
        label.className = 'pin-label';
        label.textContent = titulo;
        element.append(num, label);
        element.addEventListener('click', event => {
          event.stopPropagation();
          selectRef.current(index);
        });
        return new Marker({ element, anchor: 'center' }).setLngLat(etapa.coord).addTo(map);
      });

      const element = document.createElement('div');
      element.className = 'band-marker';
      element.setAttribute('aria-hidden', 'true');
      band.current = new Marker({ element }).setLngLat(etapas[0].coord).addTo(map);
      const vistaAerea3D = () => aerialRef.current && view3D.current;
      rutaAerea = crearRutaAerea(map, vistaAerea3D, () => activeRef.current, tramos, tema);
      function tramosPulsables(punto) {
        if (vistaAerea3D()) return rutaAerea.seleccionar(punto);
        return map.queryRenderedFeatures(punto, { layers: routeIds }).map(feature => feature.properties.index);
      }

      map.on('click', event => {
        const indices = tramosPulsables(event.point);
        const nearest = indices.reduce((selected, index) => {
          return Math.abs(index - activeRef.current) < Math.abs(selected - activeRef.current) ? index : selected;
        }, indices[0]);
        if (typeof nearest === 'number') selectRef.current(nearest);
      });
      map.on('mousemove', event => {
        map.getCanvas().style.cursor = tramosPulsables(event.point).length ? 'pointer' : '';
      });
      for (const gesto of ['dragstart', 'zoomstart', 'rotatestart', 'pitchstart']) {
        map.on(gesto, event => {
          if (runningRef.current && event.originalEvent) setFollowing(false);
        });
      }
      setReady(true);
    });

    map.on('webglcontextlost', () => setError(true));
    map.on('webglcontextrestored', () => setError(false));
    return () => {
      pins.current.forEach(pin => pin.remove());
      pins.current = [];
      band.current?.remove();
      band.current = null;
      rutaAerea?.remove();
      mapRef.current = null;
      map.remove();
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    pins.current.forEach((pin, index) => {
      const element = pin.getElement();
      element.setAttribute('aria-pressed', String(index === active));
      const referencia = musical ? puntosColumna.has(index)
        : index !== etapas.length - 1 && index % Math.ceil(etapas.length / 5) === 0;
      element.hidden = index !== active && (running || !referencia);
      if (!running || index !== active) {
        element.style.removeProperty('--pin-opacity');
        element.removeAttribute('data-faded');
        element.removeAttribute('aria-hidden');
        element.tabIndex = 0;
      }
    });
    mapRef.current.setFilter('ruta-activa', ['==', ['get', 'index'], active]);
  }, [active, ready, running, etapas, musical]);

  useEffect(() => {
    if (!ready) return;
    const opacity = running ? visibilidadEtapa(progress, active, itinerario) : 1;
    const element = pins.current[active].getElement();
    const hidden = opacity < 0.05 && document.activeElement !== element;
    element.style.setProperty('--pin-opacity', opacity);
    element.toggleAttribute('data-faded', hidden);
    if (hidden) element.setAttribute('aria-hidden', 'true');
    else element.removeAttribute('aria-hidden');
    element.tabIndex = hidden ? -1 : 0;
    band.current.setLngLat(position);
    band.current.getElement().hidden = !running || (opacity > 0.6 && position === etapas[active].coord);
  }, [position, active, ready, running, progress, etapas, itinerario]);

  useEffect(() => {
    if (!camera || !ready) return;
    const map = mapRef.current;
    if (camera.overview) {
      map.easeTo({ ...overview(map, view3D.current, itinerario), duration: 900 });
      return;
    }
    map.easeTo({
      center: camera.coord,
      zoom: 17.4,
      pitch: view3D.current ? pitch : 0,
      padding: margenesCentrados,
      duration: 950,
    });
  }, [camera, ready, itinerario]);

  useEffect(() => {
    if (!ready) return;
    const map = mapRef.current;
    const general = overview(map, is3D, itinerario);
    const { clientWidth: ancho, clientHeight: alto } = map.getContainer();
    const opciones = { ancho, alto, resumen: summary, itinerario };
    const inicioResumen = running && summary && progress === 0;
    if (inicioResumen && !following) setFollowing(true);
    if (!running || !following) {
      if (ultimoPlano.current && progress === 1 && following && !movimientoReducido.matches) {
        map.jumpTo(planoCinematico(1, general, opciones));
      }
      entrada.current = null;
      ultimoPlano.current = false;
      return;
    }

    if (movimientoReducido.matches) {
      if (!entrada.current) map.jumpTo(general);
      entrada.current = { instante: performance.now(), desde: general };
      return;
    }

    const ahora = performance.now();
    const duracionFundido = summary ? 1000 : 850;
    if (!entrada.current || entrada.current.resumen !== summary) {
      entrada.current = {
        instante: inicioResumen ? ahora - duracionFundido : ahora,
        resumen: summary,
        desde: {
          center: map.getCenter().toArray(), zoom: map.getZoom(),
          bearing: map.getBearing(), pitch: map.getPitch(), padding: map.getPadding(),
        },
      };
    }
    const destino = planoCinematico(progress, general, opciones);
    const fundido = suavizar((ahora - entrada.current.instante) / duracionFundido);
    map.jumpTo(fundido < 1 ? fundirCamaras(entrada.current.desde, destino, fundido) : destino);
    ultimoPlano.current = true;
  }, [progress, running, following, is3D, ready, summary, itinerario]);

  useEffect(() => {
    if (!running) setFollowing(true);
  }, [running]);

  useEffect(() => {
    if (!ready) return;
    const frame = requestAnimationFrame(() => mapRef.current?.resize());
    return () => cancelAnimationFrame(frame);
  }, [ready, modo]);

  useEffect(() => {
    if (!ready) return;
    const map = mapRef.current;
    map.setPaintProperty('catastro-3d', 'fill-extrusion-opacity-transition', { duration: 0 });
    map.setPaintProperty('catastro-3d', 'fill-extrusion-opacity', running ? 1 : 0.77);
    map.setPixelRatio(running ? Math.min(window.devicePixelRatio || 1, 1.35) : window.devicePixelRatio || 1);
  }, [ready, running]);

  function reset() {
    const map = mapRef.current;
    if (running && !following) {
      setFollowing(true);
      return;
    }
    if (running) setFollowing(false);
    map.easeTo({ ...overview(map, is3D, itinerario), duration: 900 });
  }

  function adjustZoom(direction) {
    if (running) setFollowing(false);
    mapRef.current.zoomTo(mapRef.current.getZoom() + direction);
  }

  function changeView() {
    const next = !is3D;
    view3D.current = next;
    setIs3D(next);
    setMapLayers(mapRef.current, aerial, next);
    if (running && following && !movimientoReducido.matches) entrada.current = null;
    else mapRef.current.easeTo({ pitch: next ? pitch : 0, bearing: next ? bearing : 0, duration: 850 });
  }

  function changeBasemap(next) {
    if (aerial === next) return;
    aerialRef.current = next;
    setMapLayers(mapRef.current, next, is3D);
    setAerial(next);
  }

  return (
    <section className={`map-panel ${aerial ? 'map-aerial' : ''}`} aria-label="Mapa del itinerario">
      <div ref={panel} className={`map-viewport ${modo ? 'map-fullscreen' : ''} ${modo === 'ampliado' ? 'map-expanded' : ''}`}
        role={modo ? 'dialog' : undefined} aria-modal={modo ? true : undefined}
        aria-label={modo ? 'Mapa del itinerario a pantalla completa' : undefined} onKeyDown={teclas}>
        <div className="map-surface" ref={container} data-ready={ready} />
        <div className="map-shade" aria-hidden="true" />
        <div className="map-caption"><Layers3 size={15} /> <span>{is3D ? 'Mapa 3D' : 'Mapa 2D'}</span></div>
        <div className="basemap-switch" role="group" aria-label="Estilo del mapa">
          <button type="button" aria-pressed={aerial} onClick={() => changeBasemap(true)} disabled={!ready || error}>Aéreo IGN</button>
          <button type="button" aria-pressed={!aerial} onClick={() => changeBasemap(false)} disabled={!ready || error}>Ilustrado</button>
        </div>
        {error && <div className="map-error"><TriangleAlert size={19} /> La vista del mapa requiere WebGL.</div>}
        {!ready && !error && <div className="map-error" role="status">Cargando el mapa…</div>}
        <div className="map-tools">
          <button ref={boton} type="button" className="fullscreen-button" aria-label={pantallaLabel} title={pantallaLabel}
            aria-pressed={Boolean(modo)} onClick={alternar} disabled={!ready || error}>
            {modo ? <Minimize size={18} /> : <Maximize size={18} />}
          </button>
          <button type="button" className="map-view" title={is3D ? 'Cambiar a vista 2D' : 'Cambiar a vista 3D'} aria-label={is3D ? 'Cambiar a vista 2D' : 'Cambiar a vista 3D'} onClick={changeView} disabled={!ready || error}>{is3D ? '2D' : '3D'}</button>
          <div className="map-zoom">
            <button type="button" aria-label="Acercar mapa" title="Acercar" onClick={() => adjustZoom(1)} disabled={!ready || error}><Plus size={19} /></button>
            <button type="button" aria-label="Alejar mapa" title="Alejar" onClick={() => adjustZoom(-1)} disabled={!ready || error}><Minus size={19} /></button>
          </div>
          <button type="button" aria-label={running && !following ? 'Reanudar cámara guiada' : 'Recentrar todo el recorrido'}
            title={running && !following ? 'Reanudar cámara guiada' : 'Recentrar recorrido'} onClick={reset} disabled={!ready || error}><LocateFixed size={18} /></button>
        </div>
        <div className="map-legend"><i /> {musical ? 'Ruta musical' : 'Itinerario'}</div>
        {modo && <div className="fullscreen-playback" role="group" aria-label="Reproducción a pantalla completa">{playback}</div>}
        <div className="map-credits">
          {aerial ? <>
            <a href="https://centrodedescargas.cnig.es/CentroDescargas/" target="_blank" rel="noreferrer">© IGN/CNIG · PNOA y MDT05</a>
            <a href="https://www.catastro.hacienda.gob.es/webinspire/index.html" target="_blank" rel="noreferrer">© Catastro</a>
            <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">© OpenMapTiles</a>
          </> : <>
            <a href="https://openfreemap.org/" target="_blank" rel="noreferrer">OpenFreeMap</a>
            <a href="https://openmaptiles.org/" target="_blank" rel="noreferrer">© OpenMapTiles</a>
          </>}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap</a>
        </div>
      </div>
    </section>
  );
}
