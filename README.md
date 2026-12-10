# Compás de calle

Demo PWA para explorar los itinerarios de Semana Santa de Doña Mencía, Córdoba. El selector aplica el tema de cada cofradía y muestra sus recorridos o los acompañamientos recogidos en el [programa de Semana Santa de 2026](https://www.menciaecoturismo.es/wp-content/uploads/2026/03/Programa-Semana-Santa-Dona-Mencia-2026-BR_compressed.pdf).

La cámara sigue la procesión por las calles, suaviza los giros y deja espacio por delante en el encuadre. La simulación normal realiza un giro de 360° y arranca a 120×. El resumen recorre el trazado en 20 segundos. Abre con un primer plano de la salida, se aleja hasta la panorámica a mitad del recorrido y recupera el mismo nivel de zoom en la llegada. Durante la reproducción aparece y se desvanece el número de la etapa activa. Arrastrar o hacer zoom permite explorar el mapa y el control de recentrado reanuda el guiado. La cámara respeta la preferencia del sistema por reducir el movimiento.

El botón de pantalla completa amplía el mapa y muestra una barra inferior con reproducción, velocidad y resumen. Si el navegador bloquea la pantalla completa nativa, el mapa se amplía al espacio disponible del visor.

## Desarrollo

```sh
npm ci
npm run dev
```

Para comprobar la instalación y la carga sin conexión, ejecuta `npm run build` y luego `npm run preview`. La PWA se puede instalar desde un origen HTTPS o desde localhost. El mapa 3D utiliza WebGL.

## GitHub Pages

El workflow [Publicar en GitHub Pages](.github/workflows/pages.yml) compila y publica la PWA tras cada cambio en `main`. El origen de publicación del repositorio debe estar configurado como **GitHub Actions**. La compilación utiliza la ruta devuelta por GitHub Pages. Para probarla en local, define `PAGES_BASE_PATH=/demo_SS` tanto al compilar como al abrir la vista previa.

## Configuración de la demo

- [src/cofradias.js](src/cofradias.js) reúne los colores temáticos, horarios y acompañamientos. [src/recorridos-calles.json](src/recorridos-calles.json) y [src/lineas-demo.json](src/lineas-demo.json) contienen los trazados aproximados sobre el callejero de OpenStreetMap.
- [src/repertorio.js](src/repertorio.js) contiene las 27 interpretaciones de la Columna y su ubicación aproximada. Los demás repertorios están pendientes. [src/itinerario.js](src/itinerario.js) calcula el avance de cada recorrido.
- El botón **Añadir audio** asocia una grabación local a la marcha seleccionada. El archivo se guarda en el navegador de ese dispositivo y se reutiliza en las interpretaciones que tienen el mismo título.
- [public/cartografia](public/cartografia) contiene nueve teselas que cubren Doña Mencía y su entorno inmediato. El mapa y la interfaz se precargan con el service worker.
- El selector alterna entre el mapa ilustrado y la vista aérea de [public/cartografia-ign](public/cartografia-ign). La vista aérea usa la ortofoto PNOA de máxima actualidad, una cuadrícula de elevaciones procedente del MDT05 y las huellas de las partes de edificio del conjunto catastral de Doña Mencía (14022). Las alturas de los edificios se estiman a partir del número de plantas. Ambos fondos se incluyen en la precarga sin conexión.

## Arquitectura

El [paquete Visor de itinerarios](packages/visor-itinerario/) reúne el mapa, la cámara y el resumen de 20 segundos en un Web Component. La demo usa ese mismo componente y conserva en React el reloj por horarios, el repertorio y el audio. El paquete se puede compilar y copiar a otras PWA, como B.CALVARIO, con el worker de MapLibre y los estilos incluidos.

React gestiona el estado de la interfaz y el reloj de simulación. Vite compila el sitio estático y vite-plugin-pwa genera el manifiesto y el service worker. MapLibre GL JS dibuja edificios extruidos a partir de teselas vectoriales y controla la cámara, la ruta y los marcadores. La demo funciona sin servidor de aplicaciones ni claves de API.

Cartografía de [OpenFreeMap](https://openfreemap.org/) y [OpenMapTiles](https://openmaptiles.org/), con datos de [OpenStreetMap](https://www.openstreetmap.org/copyright) bajo ODbL.

Ortofoto y elevaciones © [IGN/CNIG](https://centrodedescargas.cnig.es/CentroDescargas/), CC BY 4.0. Huellas y plantas de edificios © [Dirección General del Catastro](https://www.catastro.hacienda.gob.es/webinspire/index.html), conjunto INSPIRE BU 14022. El trazado procede de OpenStreetMap.
