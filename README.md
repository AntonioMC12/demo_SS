# Compás de calle

Demo PWA para previsualizar el itinerario del Cristo Amarrado a la Columna en Doña Mencía, Córdoba. La salida de la Ermita del Espíritu Santo a las 20:00 y la recogida a las 00:30 proceden del [programa de Semana Santa de 2026](https://www.menciaecoturismo.es/wp-content/uploads/2026/03/Programa-Semana-Santa-Dona-Mencia-2026-BR_compressed.pdf#page=10).

La cámara sigue la banda por las calles, suaviza los giros y deja espacio por delante en el encuadre. La simulación normal realiza un giro de 360° y arranca a 120×. El resumen recorre el trazado en 20 segundos. Abre con un primer plano de la Ermita del Espíritu Santo, se aleja hasta la panorámica a mitad del recorrido y recupera el encuadre inicial en la recogida. Durante la reproducción aparece y se desvanece el número de la etapa activa. Arrastrar o hacer zoom permite explorar el mapa y el control de recentrado reanuda el guiado. La cámara respeta la preferencia del sistema por reducir el movimiento.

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

- [src/repertorio.js](src/repertorio.js) contiene las 27 interpretaciones del repertorio facilitado y su ubicación aproximada dentro de cada tramo. [src/itinerario.js](src/itinerario.js) calcula los horarios estimados de paso.
- [src/lineas-demo.json](src/lineas-demo.json) contiene el itinerario, con coordenadas de OpenStreetMap y enlaces cartográficos por Torres y Pintor Velázquez.
- El botón **Añadir audio** asocia una grabación local a la marcha seleccionada. El archivo se guarda en el navegador de ese dispositivo y se reutiliza en las interpretaciones que tienen el mismo título.
- [public/cartografia](public/cartografia) contiene nueve teselas que cubren Doña Mencía y su entorno inmediato. El mapa y la interfaz se precargan con el service worker.
- El selector alterna entre el mapa ilustrado y la vista aérea de [public/cartografia-ign](public/cartografia-ign). La vista aérea usa la ortofoto PNOA de máxima actualidad, una cuadrícula de elevaciones procedente del MDT05 y las huellas de las partes de edificio del conjunto catastral de Doña Mencía (14022). Las alturas de los edificios se estiman a partir del número de plantas. Ambos fondos se incluyen en la precarga sin conexión.

## Arquitectura

React gestiona el estado de la interfaz y el reloj de simulación. Vite compila el sitio estático y vite-plugin-pwa genera el manifiesto y el service worker. MapLibre GL JS dibuja edificios extruidos a partir de teselas vectoriales y controla la cámara, la ruta y los marcadores. La demo funciona sin servidor de aplicaciones ni claves de API.

Cartografía de [OpenFreeMap](https://openfreemap.org/) y [OpenMapTiles](https://openmaptiles.org/), con datos de [OpenStreetMap](https://www.openstreetmap.org/copyright) bajo ODbL.

Ortofoto y elevaciones © [IGN/CNIG](https://centrodedescargas.cnig.es/CentroDescargas/), CC BY 4.0. Huellas y plantas de edificios © [Dirección General del Catastro](https://www.catastro.hacienda.gob.es/webinspire/index.html), conjunto INSPIRE BU 14022. El trazado procede de OpenStreetMap.
