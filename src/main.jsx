import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  AudioLines, ChevronDown, Clock3, Download, Headphones, MapPin, Music2,
  Pause, Play, RotateCcw, Route, Upload, Volume2, VolumeX, X, Zap,
} from 'lucide-react';
import '@fontsource-variable/manrope';
import '@fontsource-variable/playfair-display';
import '@fontsource-variable/playfair-display/wght-italic.css';
import VisorDemo from './VisorDemo.jsx';
import { segundosResumen } from '../packages/visor-itinerario/src/index.js';
import { crearItinerario } from './itinerario';
import { cofradias, programa, temaCofradia } from './cofradias';
import SelectorCofradias from './SelectorCofradias.jsx';
import { useAudio } from './audioLocal.jsx';
import './style.css';

const speeds = [1, 60, 120, 240, 480, 960];
const waveform = [9, 14, 24, 11, 18, 30, 20, 12, 21, 33, 25, 16, 11, 22, 14, 27, 34, 19, 13, 26, 31, 16, 23, 12, 19, 11, 23, 14, 8, 15, 11, 7];

function useInstall() {
  const [prompt, setPrompt] = useState(null);
  const [installed, setInstalled] = useState(() => matchMedia('(display-mode: standalone)').matches || navigator.standalone);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    function handlePrompt(event) {
      event.preventDefault();
      setPrompt(event);
    }
    function handleInstall() {
      setInstalled(true);
      setPrompt(null);
      setShowHelp(false);
    }
    window.addEventListener('beforeinstallprompt', handlePrompt);
    window.addEventListener('appinstalled', handleInstall);
    return () => {
      window.removeEventListener('beforeinstallprompt', handlePrompt);
      window.removeEventListener('appinstalled', handleInstall);
    };
  }, []);

  async function install() {
    if (!prompt) {
      setShowHelp(true);
      return;
    }
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === 'accepted') setInstalled(true);
    setPrompt(null);
  }

  return { installed, install, showHelp, setShowHelp };
}

function Recorrido({ itinerario, ruta, cofradia, tema }) {
  const { callejero, distanciaKm, duracion, etapaEn, etapas, hora, posicionEn, musical } = itinerario;
  const [time, setTime] = useState(0);
  const [running, setRunning] = useState(false);
  const [resumen, setResumen] = useState('inactivo');
  const [preview, setPreview] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(120);
  const [camera, setCamera] = useState(null);
  const clock = useRef(0);
  const stages = useRef(null);
  const audioFile = useRef(null);
  const visor = useRef(null);
  const summary = resumen !== 'inactivo';
  const resumiendo = resumen === 'reproduciendo';
  const index = etapaEn(time);
  const stage = etapas[index];
  const { audio, error, playing, play, add, available } = useAudio(stage.pieza, musical && running && !summary, preview, muted);

  useEffect(() => {
    const list = stages.current;
    const item = list.children[index];
    const bottom = item.offsetTop + item.offsetHeight;
    if (item.offsetTop < list.scrollTop) list.scrollTop = item.offsetTop;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  }, [index]);

  useEffect(() => {
    if (!running) return;
    let frame;
    let previous = performance.now();
    let shown = previous;
    const rate = speed / 60000;
    function tick(now) {
      const step = Math.min(now - previous, 250);
      clock.current = Math.min(duracion, clock.current + step * rate);
      previous = now;
      if (now - shown > 28 || clock.current >= duracion) {
        setTime(clock.current);
        shown = now;
      }
      if (clock.current >= duracion) setRunning(false);
      else frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, speed, duracion]);

  function seek(minute) {
    clock.current = minute;
    setTime(minute);
  }

  function select(index) {
    visor.current.cancelarResumen();
    const etapa = etapas[index];
    seek(etapa.minuto);
    setRunning(false);
    setMuted(false);
    setPreview(musical);
    setCamera({ coord: etapa.coord });
  }

  function toggleRoute() {
    visor.current.cancelarResumen();
    if (running) {
      setRunning(false);
      return;
    }
    if (clock.current >= duracion) {
      seek(0);
    }
    setPreview(false);
    setCamera(null);
    setRunning(true);
  }

  function toggleSummary() {
    visor.current.alternarResumen();
  }

  function reflejarResumen({ estado, progreso }) {
    setResumen(estado);
    if (estado === 'inactivo') return;
    setRunning(false);
    setPreview(false);
    setCamera(null);
    seek(itinerario.tiempoEnResumen(progreso));
  }

  function toggleAudio() {
    visor.current.cancelarResumen();
    if (running && !summary) {
      setMuted(!muted);
      return;
    }
    if (running) setRunning(false);
    const enable = !playing;
    setPreview(enable);
    if (enable) {
      setMuted(false);
      play();
    }
  }

  function chooseAudio() {
    visor.current.cancelarResumen();
    setRunning(false);
    audioFile.current.click();
  }

  function restart() {
    visor.current.cancelarResumen();
    seek(0);
    setRunning(false);
    setPreview(false);
    setCamera({ overview: true });
  }

  const playControl = slot => (
    <button type="button" slot={slot} className="route-button" aria-label={running ? 'Pausar recorrido' : 'Reproducir recorrido'} onClick={toggleRoute}>
      {running ? <Pause size={21} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
    </button>
  );
  const summaryControl = (
    <button type="button" className="summary-button" aria-pressed={resumiendo} onClick={toggleSummary}>
      {resumiendo ? <Pause size={15} /> : <Zap size={15} />}{resumiendo ? 'Pausar resumen' : resumen === 'pausado' ? 'Reanudar resumen' : `Resumen · ${segundosResumen} s`}
    </button>
  );
  const speedControl = slot => (
    <label className="speed" slot={slot}>
      <span className="sr-only">Velocidad de simulación</span>
      <select value={speed} onChange={event => {
        setSpeed(Number(event.target.value));
        visor.current.cancelarResumen();
        setCamera(null);
      }}>
        {speeds.map(item => <option key={item} value={item}>{item}×</option>)}
      </select>
      <ChevronDown size={14} />
    </label>
  );
  const finEtapa = etapas[index + 1]?.minuto ?? duracion;
  const fase = finEtapa > stage.minuto ? (time - stage.minuto) / (finEtapa - stage.minuto) : 0;

  return (
    <>
      {audio}
      <section className="procession-intro" aria-labelledby="procession-title">
        <div>
          <p className="procession-day">{ruta.dia}</p>
          <h2 id="procession-title">{cofradia.nombre}{ruta.nombre && ` · ${ruta.nombre}`}</h2>
          {ruta.nota && <p className="procession-note">{ruta.nota}</p>}
        </div>
        <div className="facts" aria-label="Datos del recorrido">
          <span><Route size={16} /> {distanciaKm} km</span>
          <span><Clock3 size={16} /> {ruta.aproximada && '≈'}{ruta.salida}{ruta.recogida ? `–${ruta.recogida}` : ' · Salida'}</span>
        </div>
      </section>

      <div className="workspace">
        <VisorDemo visor={visor} itinerario={itinerario} tema={tema} onSelect={select} onSummary={reflejarResumen}
          reproduccion={{
            activo: index, posicion: posicionEn(time, index), camara: camera, progreso: time / duracion,
            enMarcha: running, completado: time >= duracion, fase, trayecto: itinerario,
          }}>
          {playControl('controles')}{speedControl('controles')}
        </VisorDemo>
        <aside className="repertorio" aria-labelledby="stages-title">
          <div className="repertorio-heading">
            <span className="repertorio-icon">{musical ? <Music2 size={20} /> : <Route size={20} />}</span>
            <div><h2 id="stages-title">{musical ? 'Repertorio de la Columna' : 'Itinerario'}</h2>
              <p>{musical ? `${etapas.length} interpretaciones · Horas estimadas` : `${etapas.length} puntos del recorrido`}</p>
            </div>
          </div>
          <ol className="stages" ref={stages}>
            {etapas.map((item, i) => (
              <li key={i}>
                <button type="button" className={`stage ${i === index ? 'active' : ''}`}
                  aria-current={i === index ? 'step' : undefined} onClick={() => select(i)}>
                  <span className="stage-num">{String(i + 1).padStart(2, '0')}</span>
                  <strong className="stage-info">{item.pieza ?? item.lugar}</strong>
                  {musical && <span className="stage-time" aria-label={i ? `${hora(item.minuto)}, estimada` : `${hora(item.minuto)}, salida`} title={i ? 'Hora estimada de la etapa' : 'Hora publicada de salida'}>{hora(item.minuto)}</span>}
                </button>
              </li>
            ))}
          </ol>
          {musical ? <div className="audio-panel">
            <div className="audio-info">
              <span className="audio-label"><Headphones size={14} /> {available ? 'Grabación local' : 'Sin grabación'}</span>
              <strong>{stage.pieza}</strong>
            </div>
            {available && <span className={`waveform ${playing ? 'playing' : ''}`} aria-hidden="true">
              {waveform.map((height, i) => <i key={i} style={{ '--bar': `${height}px`, '--delay': `${-(i % 9) * 0.095}s` }} />)}
            </span>}
            <input ref={audioFile} type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac" hidden onChange={event => {
              const file = event.target.files[0];
              event.target.value = '';
              if (file) {
                add(file);
                setPreview(!running);
              }
            }} />
            {available && <button type="button" className="audio-button"
              aria-label={running && !summary ? (muted ? 'Activar sonido' : 'Silenciar') : (playing ? 'Pausar audio' : 'Escuchar grabación')}
              onClick={toggleAudio}>
              {running && !summary ? (muted ? <VolumeX size={19} /> : <Volume2 size={19} />)
                : (playing ? <Pause size={17} fill="currentColor" /> : <Play size={16} fill="currentColor" />)}
            </button>}
            <button type="button" className={available ? 'audio-button' : 'attach-audio'}
              aria-label={available ? 'Sustituir grabación' : 'Añadir grabación'}
              title={available ? 'Sustituir grabación local' : 'Añadir grabación local'} onClick={chooseAudio}>
              <Upload size={15} />{!available && 'Añadir audio'}
            </button>
          </div> : <p className="repertorio-pendiente"><Music2 size={16} /> Repertorio musical pendiente</p>}
          {error && <p className="audio-error" role="status">{error}</p>}
        </aside>
      </div>

      <section className="transport" aria-label="Reproducción del recorrido">
        <div className="transport-action">
          {playControl()}
          <div><h2>Simulación</h2><p>{resumiendo ? 'Resumen en curso' : running ? 'Recorrido en curso' : time >= duracion ? 'Recorrido completado' : 'Reproduce el recorrido'}</p></div>
        </div>
        <div className="timeline">
          <div className="timeline-times"><output htmlFor="recorrido">{hora(time)}</output><span>{hora(duracion)}</span></div>
          <div className="timeline-track" style={{ '--progress': `${time / duracion * 100}%` }}>
            <input id="recorrido" aria-label={ruta.recogida ? 'Hora de la simulación' : 'Avance de la simulación'} aria-valuetext={hora(time)} type="range"
              min={0} max={duracion} step={0.05} value={time} onChange={event => {
                visor.current.cancelarResumen();
                const minute = Number(event.target.value);
                const destination = etapaEn(minute);
                seek(minute);
                if (!running && destination !== index) setCamera({ coord: posicionEn(minute, destination) });
              }} />
            <div className="timeline-dots" aria-hidden="true">
              {etapas.map((item, i) => <i key={i} className={i <= index ? 'visited' : ''} style={{ left: `${item.minuto / duracion * 100}%` }} />)}
            </div>
          </div>
        </div>
        <div className="transport-controls">
          {summaryControl}
          <button type="button" className="restart-button" title="Volver al inicio" aria-label="Volver al inicio" onClick={restart}><RotateCcw size={17} /></button>
          {speedControl()}
        </div>
      </section>
      <details className="route-details">
        <summary><Route size={17} /> Calles del itinerario <span>{callejero.length} pasos por calles y plazas</span><ChevronDown size={16} /></summary>
        <ol>{callejero.map((calle, i) => <li key={i}>{calle}{musical && i === 4 && ' · Lavatorio en las Cuatro Esquinas'}</li>)}</ol>
        <p>El trazado y las horas de paso son aproximados. Consulta el <a href={programa} target="_blank" rel="noreferrer">programa de Semana Santa de 2026</a> para ver los horarios publicados.</p>
      </details>
    </>
  );
}

function App() {
  const installation = useInstall();
  const [seleccion, setSeleccion] = useState({ cofradia: 'columna', ruta: 'columna' });
  const cofradia = cofradias.find(({ id }) => id === seleccion.cofradia);
  const ruta = cofradia.rutas?.find(({ id }) => id === seleccion.ruta) ?? cofradia.rutas?.[0];
  const itinerario = useMemo(() => ruta && crearItinerario(ruta), [ruta]);
  const tema = useMemo(() => temaCofradia(cofradia), [cofradia]);

  function abrirRuta(id) {
    const grupo = cofradias.find(({ rutas }) => rutas?.some(ruta => ruta.id === id));
    setSeleccion({ cofradia: grupo.id, ruta: id });
  }

  return (
    <div className="app-shell" style={{
      '--cofradia': tema.color,
      '--cofradia-secundario': tema.secundario,
      '--gold': tema.acento,
      '--cofradia-realce': tema.realce,
    }}>
      <header className="topbar">
        <div className="top-inner">
          <div className="brand"><span className="brand-icon"><AudioLines size={22} strokeWidth={1.85} /></span>Compás<span className="brand-tail">de calle</span></div>
          <div className="top-actions">
            <span className="demo-badge"><span /> Demo interactiva</span>
            {!installation.installed && <button className="install-button" type="button" onClick={installation.install}><Download size={16} /><span>Instalar app</span></button>}
          </div>
        </div>
      </header>
      <main className="page">
        <section className="intro" aria-labelledby="title">
          <div>
            <p className="eyebrow"><MapPin size={15} /> Semana Santa 2026</p>
            <h1 id="title">Doña Mencía <em>en compás.</em></h1>
          </div>
        </section>
        <SelectorCofradias activa={cofradia.id} seleccionar={id => setSeleccion({ cofradia: id })} />
        {cofradia.rutas?.length > 1 && <div className="procession-tabs" role="group" aria-label="Recorridos del Calvario">
          {cofradia.rutas.map(item => (
            <button type="button" key={item.id} aria-pressed={ruta.id === item.id} onClick={() => abrirRuta(item.id)}>{item.nombre}</button>
          ))}
        </div>}
        {ruta ? <Recorrido key={ruta.id} itinerario={itinerario} ruta={ruta} cofradia={cofradia} tema={tema} /> : (
          <section className="acompanamientos" aria-labelledby="acompanamientos-title">
            <p className="procession-day">Acompañamiento</p>
            <h2 id="acompanamientos-title">{cofradia.nombre}</h2>
            <ul>
              {cofradia.acompana.map(([dia, nombre, id]) => (
                <li key={nombre}>
                  <div><strong>{nombre}</strong><span>{dia}</span></div>
                  {id && <button type="button" aria-label={`Ver itinerario de ${nombre}`} onClick={() => abrirRuta(id)}><Route size={16} /> Ver itinerario</button>}
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      {installation.showHelp && <InstallHelp close={() => installation.setShowHelp(false)} />}
    </div>
  );
}

function InstallHelp({ close }) {
  const dialog = useRef(null);
  useEffect(() => { dialog.current.showModal(); }, []);
  return (
    <dialog ref={dialog} onClose={close} className="install-help">
      <button type="button" className="dialog-close" aria-label="Cerrar" onClick={() => dialog.current.close()}><X size={20} /></button>
      <h2>Instalar Compás de calle</h2>
      <p>En el menú del navegador, busca <strong>Instalar aplicación</strong> o <strong>Añadir a pantalla de inicio</strong>. En Safari para iPhone, encontrarás esa opción en <strong>Compartir</strong>.</p>
    </dialog>
  );
}

createRoot(document.getElementById('root')).render(<App />);
