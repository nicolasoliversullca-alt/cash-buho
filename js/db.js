// =========================================================
// db.js · Guardar y leer datos en el celular (IndexedDB)
//
// IndexedDB es una pequeña base de datos que trae el navegador.
// Los datos se quedan SOLO en este celular: no se envían a ningún lado.
//
// Al abrir la app cargamos todo en memoria (el objeto "datos")
// para que las pantallas lo lean rápido. Cada vez que algo cambia,
// lo guardamos en memoria y también en IndexedDB.
// =========================================================

const NOMBRE_BD = 'cashbuho';
const VERSION_BD = 2; // 2: se agregaron 'deudas' y 'programados'

// Las "tablas" (en IndexedDB se llaman almacenes)
export const ALMACENES = ['ajustes', 'cuentas', 'tipos', 'casillas', 'movimientos', 'deudas', 'programados'];
export const LISTAS = ALMACENES.filter((n) => n !== 'ajustes');

// Lo que la app trae creado desde el inicio.
// Solo "Diezmo y ofrendas": el resto lo crea cada persona.
export const TIPO_DIEZMO = { id: 'diezmo', nombre: 'Diezmo y ofrendas', grupo: 'necesidad', fijo: true, orden: 0 };
// Los pagos de deudas se registran como gasto de Necesidad (regla 50/30/20).
// Este tipo no aparece en Nuevo gasto: se usa desde la pantalla Deudas.
export const TIPO_DEUDAS = { id: 'deudas', nombre: 'Pago de deudas', grupo: 'necesidad', fijo: true, oculto: true, orden: 1 };

export const AJUSTES_INICIALES = {
  perfil: null,            // { nombre, diaCobro, ciudad, moneda, creado }
  pin: null,               // { sal, hash }  (el PIN nunca se guarda tal cual)
  reparto: { ahorro: 20, necesidades: 50, gustos: 30 },
  guiaVista: false,        // ¿ya vio la guía de bienvenida?
  ofrecerDiezmo: true,     // ofrecer "Registrar diezmo y ofrendas" al guardar un ingreso
  ahorroInicial: 0,        // ahorro que la persona ya tenía al empezar (en centavos)
  ultimoRespaldo: null,    // fecha del último respaldo exportado
  respaldoPospuesto: null, // "recordar después" del aviso de respaldo
  ocultarMontos: false,    // el botón del ojo en Inicio
};

// Todo lo que la app sabe, en memoria
export const datos = {
  ajustes: { ...AJUSTES_INICIALES },
  cuentas: [],
  tipos: [],
  casillas: [],
  movimientos: [],
  deudas: [],
  programados: [],
};

let bd = null;

function abrir() {
  return new Promise((resolver, fallar) => {
    const pedido = indexedDB.open(NOMBRE_BD, VERSION_BD);
    pedido.onupgradeneeded = () => {
      const b = pedido.result;
      if (!b.objectStoreNames.contains('ajustes')) b.createObjectStore('ajustes', { keyPath: 'clave' });
      for (const nombre of LISTAS) {
        if (!b.objectStoreNames.contains(nombre)) b.createObjectStore(nombre, { keyPath: 'id' });
      }
    };
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => fallar(pedido.error);
  });
}

// Convierte un pedido de IndexedDB en una promesa (para usar "await")
function esperar(pedido) {
  return new Promise((resolver, fallar) => {
    pedido.onsuccess = () => resolver(pedido.result);
    pedido.onerror = () => fallar(pedido.error);
  });
}
function terminar(transaccion) {
  return new Promise((resolver, fallar) => {
    transaccion.oncomplete = () => resolver();
    transaccion.onerror = () => fallar(transaccion.error);
    transaccion.onabort = () => fallar(transaccion.error);
  });
}

// Lee todo de IndexedDB y lo pone en "datos"
export async function cargar() {
  bd = await abrir();
  const t = bd.transaction(ALMACENES, 'readonly');
  const [ajustes, ...listas] = await Promise.all(
    ALMACENES.map((n) => esperar(t.objectStore(n).getAll()))
  );
  datos.ajustes = { ...AJUSTES_INICIALES };
  for (const fila of ajustes) datos.ajustes[fila.clave] = fila.valor;
  LISTAS.forEach((n, i) => { datos[n] = listas[i]; });
  ordenar();

  // Tipos que la app trae creados: si faltan, los creamos
  for (const tipo of [TIPO_DIEZMO, TIPO_DEUDAS]) {
    if (!datos.tipos.some((x) => x.id === tipo.id)) await guardar('tipos', { ...tipo });
  }
}

function ordenar() {
  datos.cuentas.sort((a, b) => (a.creado || '').localeCompare(b.creado || ''));
  datos.tipos.sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99) || (a.creado || '').localeCompare(b.creado || ''));
  datos.casillas.sort((a, b) => (a.creado || '').localeCompare(b.creado || ''));
  // Movimientos: los más nuevos primero
  datos.movimientos.sort((a, b) => b.fecha.localeCompare(a.fecha) || (b.creado || '').localeCompare(a.creado || ''));
  datos.deudas.sort((a, b) => (a.fechaLimite || '9999').localeCompare(b.fechaLimite || '9999') || (a.creado || '').localeCompare(b.creado || ''));
  datos.programados.sort((a, b) => a.dia - b.dia || (a.creado || '').localeCompare(b.creado || ''));
}

export async function guardarAjuste(clave, valor) {
  datos.ajustes[clave] = valor;
  const t = bd.transaction('ajustes', 'readwrite');
  t.objectStore('ajustes').put({ clave, valor });
  await terminar(t);
}

// Guarda (crea o actualiza) un registro en un almacén
export async function guardar(almacen, objeto) {
  if (!objeto.id) objeto.id = nuevoId();
  if (!objeto.creado) objeto.creado = new Date().toISOString();
  const t = bd.transaction(almacen, 'readwrite');
  t.objectStore(almacen).put(objeto);
  await terminar(t);
  const lista = datos[almacen];
  const i = lista.findIndex((x) => x.id === objeto.id);
  if (i >= 0) lista[i] = objeto; else lista.push(objeto);
  ordenar();
  return objeto;
}

export async function borrar(almacen, id) {
  const t = bd.transaction(almacen, 'readwrite');
  t.objectStore(almacen).delete(id);
  await terminar(t);
  datos[almacen] = datos[almacen].filter((x) => x.id !== id);
}

// Reemplaza TODOS los datos (se usa al importar un respaldo)
export async function reemplazarTodo(nuevos, ajustesQueSeQuedan = {}) {
  const t = bd.transaction(ALMACENES, 'readwrite');
  for (const n of ALMACENES) t.objectStore(n).clear();
  const ajustes = { ...AJUSTES_INICIALES, ...(nuevos.ajustes || {}), ...ajustesQueSeQuedan };
  for (const [clave, valor] of Object.entries(ajustes)) t.objectStore('ajustes').put({ clave, valor });
  for (const n of LISTAS) {
    for (const obj of nuevos[n] || []) t.objectStore(n).put(obj);
  }
  await terminar(t);
  await cargar();
}

// Borra absolutamente todo lo de este celular
export async function borrarTodo() {
  const t = bd.transaction(ALMACENES, 'readwrite');
  for (const n of ALMACENES) t.objectStore(n).clear();
  await terminar(t);
  await cargar();
}

export function nuevoId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
}

// Pide al navegador que no borre los datos aunque falte espacio
export async function pedirAlmacenamientoPersistente() {
  try {
    if (navigator.storage && navigator.storage.persist) await navigator.storage.persist();
  } catch (e) { /* no pasa nada si no se puede */ }
}
