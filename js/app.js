// =========================================================
// app.js · El "director" de la app
//
// 1. Carga los datos del celular.
// 2. Decide qué pantalla mostrar:
//    - si es la primera vez → "Configura tu app"
//    - si hay PIN y está bloqueada → pantalla de PIN
//    - si no → la pantalla que dice la dirección (#/inicio, #/cuentas…)
// 3. Activa el modo sin internet (service worker).
// =========================================================

import { cargar, datos } from './db.js';
import { nav, rutaActual, ir } from './nav.js';
import { sesion, tienePin, vigilarSalidas, bloquear } from './seguridad.js';
import { abrirHoja, cerrarHojas, icono, aviso, encogerMontos, $ } from './ui.js';
import { exportarRespaldo } from './respaldo.js';

import * as configura from './pantallas/configura.js';
import * as bloqueo from './pantallas/bloqueo.js';
import * as inicio from './pantallas/inicio.js';
import * as cuentas from './pantallas/cuentas.js';
import * as ingreso from './pantallas/ingreso.js';
import * as gasto from './pantallas/gasto.js';
import * as ajustes from './pantallas/ajustes.js';
import * as perfil from './pantallas/perfil.js';
import * as deudas from './pantallas/deudas.js';
import * as agenda from './pantallas/agenda.js';
import * as resumen from './pantallas/resumen.js';
import * as reportes from './pantallas/reportes.js';
import { sumarIngresosAutomaticos } from './programados.js';
import { preguntarCuotas } from './pantallas/deudas.js';
import { iniciarGuia, guiaPendiente, guiaActiva } from './guia.js';
import { aplicarLetras } from './letras.js';

const PANTALLAS = {
  inicio, cuentas, ingreso, gasto, ajustes, perfil, deudas, agenda, resumen, reportes,
};

const raiz = document.getElementById('app');
let pantallaAnterior = null;

function dibujar() {
  cerrarHojas();
  let { pantalla, params } = rutaActual();
  let modulo;

  if (!datos.ajustes.perfil) {
    pantalla = 'configura';
    modulo = configura;
  } else if (sesion.bloqueada) {
    pantalla = 'bloqueo';
    modulo = bloqueo;
  } else {
    modulo = PANTALLAS[pantalla];
    if (!modulo) { ir('#/inicio'); return; }
  }

  // Al cambiar de pantalla, la anterior olvida lo que tenía a medio llenar
  if (pantallaAnterior && pantallaAnterior !== pantalla) {
    const anterior = PANTALLAS[pantallaAnterior];
    if (anterior && anterior.salir) anterior.salir();
  }
  const cambio = pantallaAnterior !== pantalla;
  pantallaAnterior = pantalla;

  aplicarLetras(); // por si cambió (importar respaldo, borrar datos)
  modulo.pintar(raiz, params, pantalla);
  encogerMontos(raiz);
  if (cambio) window.scrollTo(0, 0);

  // En Inicio: la primera vez, la guía; si no, preguntar por las cuotas que llegaron
  if (pantalla === 'inicio') {
    if (guiaPendiente()) iniciarGuia();
    else if (!guiaActiva()) setTimeout(preguntarCuotas, 500);
  }
}

nav.refrescar = dibujar;
window.addEventListener('resize', () => encogerMontos(raiz));

// Botón de menú (las tres rayas) de la cabecera
document.addEventListener('click', (e) => {
  const boton = e.target.closest('[data-accion="menu"]');
  if (!boton) return;
  abrirHoja({
    titulo: 'Menú',
    contenido: `
      <div class="glass lista">
        ${[
          ['#/inicio', 'inicio', 'verde', 'Inicio'],
          ['#/ingreso', 'ingreso', 'naranja', 'Nuevo ingreso'],
          ['#/gasto', 'gasto', 'rojo', 'Nuevo gasto'],
          ['#/deudas', 'deudas', 'morado', 'Deudas'],
          ['#/cuentas', 'cuentas', 'azul', 'Mis cuentas'],
          ['#/agenda', 'agenda', 'azul', 'Agenda'],
          ['#/resumen', 'resumen', 'verde', 'Resumen'],
          ['#/reportes', 'grafico', 'azul', 'Reportes'],
          ['#/perfil', 'persona', 'verde', 'Mi perfil'],
          ['#/ajustes', 'ajustes', 'gris', 'Ajustes'],
        ].map(([href, ic, color, texto]) => `
          <a class="mov" href="${href}" data-cerrar>
            <div class="ico ${color}">${icono(ic, { color: '#fff' })}</div>
            <div class="txt"><div class="t1">${texto}</div></div>
          </a>`).join('')}
        <button class="mov" id="m-respaldo">
          <div class="ico azul">${icono('respaldo', { color: '#fff' })}</div>
          <div class="txt"><div class="t1">Hacer respaldo ahora</div></div>
        </button>
        ${tienePin() ? `
        <button class="mov" id="m-bloquear">
          <div class="ico gris">${icono('candado', { color: '#fff' })}</div>
          <div class="txt"><div class="t1">Bloquear app</div></div>
        </button>` : ''}
      </div>`,
    alAbrir(hoja, cerrar) {
      $(hoja, '#m-respaldo').onclick = async () => { cerrar(); if (await exportarRespaldo()) dibujar(); };
      const b = $(hoja, '#m-bloquear');
      if (b) b.onclick = () => { cerrar(); bloquear(); dibujar(); };
    },
  });
});

// ---------- Modo sin internet y actualizaciones automáticas ----------
function activarServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  // Si ya había una versión controlando la página, al llegar una nueva recargamos
  const habiaVersion = !!navigator.serviceWorker.controller;
  let recargando = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!habiaVersion || recargando) return;
    recargando = true;
    sessionStorage.setItem('cb-actualizada', '1');
    location.reload();
  });
  navigator.serviceWorker.register('sw.js').then((registro) => {
    // Buscar actualizaciones cada vez que se vuelve a la app
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') registro.update().catch(() => {});
    });
  }).catch((e) => console.warn('No se pudo activar el modo sin internet:', e));
}

async function arrancar() {
  try {
    await cargar();
    aplicarLetras(); // el tamaño de letra elegido en Ajustes
  } catch (e) {
    console.error(e);
    raiz.innerHTML = `<div class="pantalla"><div class="glass tarjeta">
      <div class="h">No se pudo abrir la base de datos</div>
      <div class="texto">Puede pasar en modo incógnito o si el navegador no tiene espacio.
        Prueba abrir la app en una ventana normal de Chrome o Safari.</div></div></div>`;
    return;
  }
  if (tienePin()) sesion.bloqueada = true;
  // Ingresos fijos de la Agenda cuya fecha ya llegó: se suman solos
  if (datos.ajustes.perfil) await sumarIngresosAutomaticos();
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState === 'visible' && datos.ajustes.perfil && (await sumarIngresosAutomaticos())) dibujar();
  });
  vigilarSalidas(dibujar);
  window.addEventListener('hashchange', dibujar);
  dibujar();
  activarServiceWorker();
  if (sessionStorage.getItem('cb-actualizada')) {
    sessionStorage.removeItem('cb-actualizada');
    aviso('Cash-Búho se actualizó ✓');
  }
}

arrancar();
