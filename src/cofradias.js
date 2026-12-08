export const programa = 'https://www.menciaecoturismo.es/wp-content/uploads/2026/03/Programa-Semana-Santa-Dona-Mencia-2026-BR_compressed.pdf';

const ramos = 'Domingo de Ramos · 29 de marzo';
const lunes = 'Lunes Santo · 30 de marzo';
const martes = 'Martes Santo · 31 de marzo';
const miercoles = 'Miércoles Santo · 1 de abril';
const jueves = 'Jueves Santo · 2 de abril';
const viernes = 'Viernes Santo · 3 de abril';
const sabado = 'Sábado Santo · 4 de abril';
const domingo = 'Domingo de Resurrección · 5 de abril';

export const cofradias = [
  { id: 'borriquita', nombre: 'Borriquita', color: '#D71920',
    rutas: [{ id: 'borriquita', dia: ramos, salida: '17:00', recogida: '20:00' }] },
  { id: 'huerto', nombre: 'Oración en el Huerto', color: '#24572D',
    rutas: [{ id: 'huerto', dia: lunes, salida: '20:00', recogida: '23:30', nota: 'Acto del Prendimiento durante la recogida.' }] },
  { id: 'cautivo', nombre: 'Cautivo y Estrella', color: '#293F91',
    rutas: [{ id: 'cautivo', dia: martes, salida: '20:00', recogida: '23:30' }] },
  { id: 'evangelistas', nombre: 'Evangelistas y Pregoneros', color: '#625333',
    acompana: [
      [lunes, 'Huerto', 'huerto'], [martes, 'Cautivo y Estrella', 'cautivo'],
      [miercoles, 'San Juan y Magdalena', 'san-juan'], ['Noche del miércoles al jueves', 'Calvario · Silencio', 'silencio'],
      [jueves, 'Columna', 'columna'], [jueves, 'Dolores', 'dolores'],
      [viernes, 'Santo Sepulcro', 'sepulcro'], [viernes, 'Expiración', 'expiracion'],
    ] },
  { id: 'apostoles', nombre: 'Apóstoles', color: '#137D89',
    acompana: [
      [ramos, 'Borriquita', 'borriquita'], [lunes, 'Huerto', 'huerto'], [jueves, 'Lavatorio en la parroquia'],
      [viernes, 'Nazareno, Amargura y Hermanos de Cruz', 'nazareno'],
    ] },
  { id: 'san-juan', nombre: 'San Juan y Magdalena', color: '#80152C', secundario: '#005C43',
    rutas: [{ id: 'san-juan', dia: miercoles, salida: '19:00', recogida: '22:00' }] },
  { id: 'calvario', nombre: 'Cristo del Calvario', color: '#171717',
    rutas: [
      { id: 'via-crucis', nombre: 'Vía Crucis', dia: ramos, salida: '20:30', aproximada: true },
      { id: 'silencio', nombre: 'Silencio', dia: 'Madrugada del jueves · 2 de abril', salida: '00:00', recogida: '04:00',
        nota: 'Recogida en la Ermita del Espíritu Santo.' },
      { id: 'subida', nombre: 'Subida', dia: viernes, salida: '13:00', recogida: '16:00' },
    ] },
  { id: 'columna', nombre: 'Amarrado a la Columna', color: '#8C1830',
    rutas: [{ id: 'columna', dia: jueves, salida: '20:00', recogida: '00:30',
      nota: 'Salida y recogida en la Ermita del Espíritu Santo. Lavatorio en las Cuatro Esquinas.' }] },
  { id: 'dolores', nombre: 'Virgen de los Dolores', color: '#171717',
    rutas: [{ id: 'dolores', dia: jueves, salida: '20:30', recogida: '00:30' }] },
  { id: 'nazareno', nombre: 'Nazareno y Amargura', color: '#392B70',
    rutas: [{ id: 'nazareno', dia: viernes, salida: '06:00', recogida: '10:30', nota: 'Bendición a las 09:00.' }] },
  { id: 'expiracion', nombre: 'Expiración y Caridad', color: '#8C1830',
    rutas: [{ id: 'expiracion', dia: viernes, salida: '20:30', recogida: '23:30', nota: 'Tras la recogida, traslado del Cristo a la parroquia.' }] },
  { id: 'sepulcro', nombre: 'Santo Sepulcro y Amor', color: '#625333', secundario: '#171717',
    rutas: [{ id: 'sepulcro', dia: viernes, salida: '20:30', recogida: '23:30', nota: 'Salida y recogida en la parroquia.' }] },
  { id: 'soledad', nombre: 'Soledad y Esperanza', color: '#006B39',
    rutas: [{ id: 'soledad', dia: sabado, salida: '19:30', recogida: '23:00' }] },
  { id: 'resucitado', nombre: 'Resucitado', color: '#D71920',
    rutas: [{ id: 'resucitado', dia: domingo, salida: '12:00', recogida: '15:00' }] },
];

export function temaCofradia(cofradia) {
  const { color, secundario = color } = cofradia;
  const aclarar = peso => '#' + [1, 3, 5].map(i => {
    const canal = parseInt(color.slice(i, i + 2), 16);
    return Math.round(canal + (255 - canal) * peso).toString(16).padStart(2, '0');
  }).join('');
  return { color, secundario, acento: aclarar(0.54), realce: aclarar(0.82) };
}
