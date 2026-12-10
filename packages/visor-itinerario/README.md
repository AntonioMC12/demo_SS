# Visor de itinerarios

`<visor-itinerario>` dibuja un itinerario GeoJSON con MapLibre y lo recorre en 20 segundos de reproducción. El resumen abre cerca de la salida, se aleja a mitad del recorrido y recupera el zoom inicial en la llegada. Pausar detiene el reloj. Con movimiento reducido, el marcador sigue avanzando y la cámara permanece en la panorámica.

## Compilar y empaquetar

Desde la raíz de `demo_SS`, con Node.js 24:

```sh
npm ci
npm run build:visor
npm run pack:visor
```

`npm run build:visor` escribe el módulo ESM y sus recursos en `packages/visor-itinerario/dist/`. `npm run pack:visor` vuelve a compilar y genera `packages/visor-itinerario/compas-de-calle-visor-itinerario-0.1.0.tgz`. La acción **Empaquetar visor de itinerarios** adjunta el tarball a las ejecuciones de la PR. No publica la demo.

Para generar una versión nueva, actualiza el campo `version` en `packages/visor-itinerario/package.json` y ejecuta `npm run pack:visor`. Copia o sustituye todo el directorio `dist/` de esa versión en el consumidor.

## Consumir desde B.CALVARIO

Extrae el tarball o instálalo con `npm install ./compas-de-calle-visor-itinerario-0.1.0.tgz`. Copia el directorio `dist/` del paquete instalado a una ruta pública de la PWA (por ejemplo `vendor/visor-itinerario/`). Conserva juntos estos archivos y su estructura:

- `visor-itinerario.js` registra el elemento.
- `visor.css` y `maplibre-gl.css` se cargan automáticamente dentro del Shadow DOM.
- `assets/maplibre-gl-worker-*.js` se resuelve desde el módulo. El hash puede cambiar en cada compilación.
- `LICENSE-MapLibre.txt` acompaña a la distribución.

Sirve el directorio por HTTP o HTTPS. Usa una URL relativa al módulo del consumidor para admitir subrutas como GitHub Pages. Si la PWA precarga recursos para usarlos sin conexión, añade el módulo, los dos estilos, el worker y la cartografía local a su precaché.

```html
<visor-itinerario id="ruta"></visor-itinerario>
<script type="module">
  import './vendor/visor-itinerario/visor-itinerario.js';

  const visor = document.querySelector('#ruta');
  visor.trazado = {
    type: 'LineString',
    coordinates: [[-4.46965, 37.58735], [-4.46826, 37.58810], [-4.46759, 37.58904]],
  };
  visor.etapas = [{ nombre: 'Salida de prueba', vertice: 0 }, 'Calle sin marcador'];
</script>
```

El directorio [ejemplo](ejemplo/) incluye una página sin React y un fondo local con datos ficticios de Nueva Carteya. Para abrirla, sirve la raíz del paquete empaquetado y navega a `ejemplo/`. Conserva `ejemplo/` y `dist/` como directorios hermanos.

## API

| Propiedad | Formato |
|---|---|
| `trazado` | Geometría GeoJSON `LineString` o `Feature` con esa geometría. Coordenadas WGS84 `[longitud, latitud]`, al menos dos puntos y longitud mayor que cero. El encuadre se calcula a partir de la geometría. |
| `etapas` | Lista ordenada de cadenas u objetos `{ nombre, vertice }` o `{ nombre, fraccion }`. `vertice` es un índice desde cero y `fraccion` es una posición entre 0 y 1 por distancia recorrida. Con `{ nombre }` la etapa aparece solo en la lista. |
| `tema` | Objeto opcional con colores CSS `acento`, `realce` y `fondo`. Para dimensionar el mapa, aplica `--visor-alto` al elemento. |
| `configMapa` | Configuración opcional por localidad. Sin cartografía se muestra el trazado sobre un fondo neutro. |

Con solo `etapas`, el componente muestra la lista. Con solo `trazado`, muestra el mapa y el resumen. Para actualizar los datos, asigna nuevos valores a las propiedades. El componente agrupa asignaciones síncronas y libera el mapa y el reloj anteriores.

### Cartografía por localidad

- `configMapa.ilustrado` acepta `sources`, `layers`, `glyphs` y `sprite` de un estilo MapLibre. `capas3D` enumera las capas que se apagan en 2D. `ocultarEnAereo` enumera las que se ocultan al activar el fondo aéreo.
- `configMapa.aereo` habilita el selector de fondos. Su `ortofoto` admite una fuente MapLibre `image` o `raster`. `relieve` admite una fuente `raster-dem` y `exageracion` fija el factor de relieve. `edificios` acepta `{ fuente, paint, minzoom, 'source-layer' }` para una capa de extrusión con una fuente GeoJSON o vectorial.
- Ambos fondos aceptan `etiqueta` y `creditos: [{ nombre, url }]`. Proporciona los créditos que exija cada fuente. Usa URLs absolutas o resueltas respecto al módulo de tu aplicación para alojar los datos bajo una subruta.
- `bearing`, `pitch`, `zoomMax` y `limites` son opcionales para ajustar la cámara inicial. Reserva los identificadores con prefijo `visor-` para las capas y fuentes internas.

La [configuración de Doña Mencía](../../src/mapaDonaMencia.js) muestra cómo combinar ortofoto, relieve y edificios extruidos. El paquete contiene el visor y el ejemplo ficticio. La cartografía de cada localidad la aporta el consumidor.

### Métodos, eventos e integración de la demo

- `alternarResumen()` inicia, pausa, reanuda o vuelve a reproducir el resumen. `cancelarResumen()` sale de ese modo.
- `visorlisto` se emite al cargar el mapa. `resumencambio` incluye `{ estado, progreso, posicion, activo }`, con posiciones durante el resumen y estados `inactivo`, `reproduciendo`, `pausado` y `completado`. `etapaseleccionada` incluye `{ index, etapa, coord }`.
- La demo oculta la lista interna con `ocultar-lista`, aporta los controles de simulación para pantalla completa con `slot="controles"` y sincroniza su propio reloj mediante `reproduccion`. Esta integración conserva los horarios, las pausas y el audio de la demo. Para usar el resumen en B.CALVARIO basta con proporcionar el GeoJSON.
