// =========================================================
// sw.js · "Service worker": hace que la app funcione SIN internet
//
// La primera vez que se abre la app, este archivo guarda una copia
// de todos sus archivos en el celular (la "caché"). Después, la app
// se abre desde esa copia, haya o no internet.
//
// Para publicar una actualización: subir el número de VERSION
// (y el de js/version.js). El celular nota que este archivo cambió,
// descarga la nueva copia y la app se recarga sola.
// =========================================================

const VERSION = '1.3.0';
const CACHE = `cashbuho-${VERSION}`;

const ARCHIVOS = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/estilos.css',
  'fuentes/inter.woff2',
  'img/fondo.jpg',
  'img/iconos/apple-touch-icon.png',
  'img/iconos/favicon-48.png',
  'img/iconos/icono-192.png',
  'img/iconos/icono-512.png',
  'img/iconos/icono-maskable-512.png',
  'img/logo.png',
  'js/app.js',
  'js/avisos.js',
  'js/cuotas.js',
  'js/db.js',
  'js/dinero.js',
  'js/excel.js',
  'js/guia.js',
  'js/instalar.js',
  'js/letras.js',
  'js/nav.js',
  'js/pantallas/agenda.js',
  'js/pantallas/ajustes.js',
  'js/pantallas/bloqueo.js',
  'js/pantallas/configura.js',
  'js/pantallas/cuentas.js',
  'js/pantallas/deudas.js',
  'js/pantallas/gasto.js',
  'js/pantallas/ingreso.js',
  'js/pantallas/inicio.js',
  'js/pantallas/perfil.js',
  'js/pantallas/reportes.js',
  'js/pantallas/resumen.js',
  'js/programados.js',
  'js/respaldo.js',
  'js/seguridad.js',
  'js/ui.js',
  'js/version.js',
];

// 1. Instalar: guardar la copia de todos los archivos
self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ARCHIVOS.map((url) => new Request(url, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

// 2. Activar: borrar las copias de versiones viejas
self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((nombres) => Promise.all(nombres.filter((n) => n.startsWith('cashbuho-') && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// 3. Cada vez que la app pide un archivo: darlo desde la copia guardada
self.addEventListener('fetch', (evento) => {
  const pedido = evento.request;
  if (pedido.method !== 'GET' || new URL(pedido.url).origin !== self.location.origin) return;

  if (pedido.mode === 'navigate') {
    // Abrir la app: siempre la página principal guardada
    evento.respondWith(caches.match('index.html').then((r) => r || fetch(pedido)));
    return;
  }
  evento.respondWith(
    caches.match(pedido, { ignoreSearch: true }).then((r) => r || fetch(pedido))
  );
});
