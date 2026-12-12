// =========================================================
// guia.js · Guía de bienvenida (la primera vez que se abre la app)
//
// Oscurece la pantalla, ilumina una parte de Inicio y muestra una
// ventanita con una explicación muy corta. Se puede saltar en
// cualquier momento y volver a ver desde Ajustes.
// =========================================================

import { datos, guardarAjuste } from './db.js';
import { ir, rutaActual } from './nav.js';
import { esc } from './ui.js';

const PASOS = [
  { titulo: '¡Bienvenido a Cash-Búho! 🦉', texto: 'Te muestro en un minuto cómo funciona. Puedes saltar la guía cuando quieras.' },
  { donde: '.oscuro', titulo: 'Disponible para gastar', texto: 'Es el dinero que puedes usar: lo que tienes en tus cuentas <b>menos</b> tu ahorro.' },
  { donde: '.oscuro .pie', titulo: 'Ahorro apartado', texto: 'Cada vez que recibes dinero, la app aparta primero tu ahorro (20%). Ese dinero no se toca.' },
  { donde: '#campana', titulo: 'La campanita', texto: 'Aquí aparece lo que tienes pendiente: pagos que se acercan, cuotas por confirmar, tu diezmo, el respaldo…' },
  { donde: '.accion.ingreso', titulo: 'Ingreso', texto: 'Registra el dinero que recibes. Se reparte solo: <b>20% ahorro, 50% necesidades y 30% gustos</b>. Tu sueldo se puede sumar solo cada mes.' },
  { donde: '.accion.gasto', titulo: 'Gasto', texto: 'Registra lo que gastas y marca si fue <b>necesidad</b>, <b>gusto</b> o <b>ahorro</b>. "Diezmo y ofrendas" viene primero.' },
  { donde: '.accion.deudas', titulo: 'Deudas', texto: 'Anota lo que debes y quién te debe. Puedes pagar en cuotas y que se descuenten solas.' },
  { donde: '.menu-abajo a[href="#/agenda"]', titulo: 'Agenda', texto: 'Tu calendario: programa tu sueldo y tus pagos fijos (internet, alquiler…).' },
  { donde: '.menu-abajo a[href="#/cuentas"]', titulo: 'Cuentas', texto: 'Dónde está tu dinero: efectivo, bancos y QR. Aquí también pasas dinero de una cuenta a otra.' },
  { donde: '.menu-abajo a[href="#/resumen"]', titulo: 'Resumen', texto: 'Cómo te fue en el mes, en qué gastaste y tus reportes para descargar.' },
  { donde: '.menu-abajo a[href="#/ajustes"]', titulo: 'Ajustes', texto: 'Cambia los porcentajes, haz tu <b>respaldo</b> y vuelve a ver esta guía.' },
  { titulo: '¡Listo para empezar! ✓', texto: 'Tus datos se guardan solo en este celular. Haz un respaldo cada cierto tiempo desde Ajustes.', final: true },
];

let activa = null;

export function guiaActiva() { return !!activa || esperando; }

// La primera vez (o al volver a verla desde Ajustes)
let esperando = false;
export function iniciarGuia() {
  if (activa || esperando) return;
  esperando = true;
  if (rutaActual().pantalla !== 'inicio') ir('#/inicio');
  // Esperar a que Inicio esté dibujado
  setTimeout(() => { esperando = false; montar(); }, 250);
}

function montar() {
  const capa = document.createElement('div');
  capa.className = 'guia';
  capa.setAttribute('role', 'dialog');
  capa.setAttribute('aria-modal', 'true');
  capa.setAttribute('aria-label', 'Guía de la app');
  capa.innerHTML = `<div class="guia-luz"></div><div class="guia-globo glass"><div class="guia-flecha"></div><div class="guia-cuerpo"></div></div>`;
  document.body.appendChild(capa);
  activa = { capa, paso: 0 };
  window.addEventListener('resize', recolocar);
  document.addEventListener('keydown', teclado);
  mostrar();
}

function teclado(e) {
  if (e.key === 'Escape') terminar();
  if (e.key === 'ArrowRight') mover(1);
  if (e.key === 'ArrowLeft') mover(-1);
}

function mover(n) {
  if (!activa) return;
  const sig = activa.paso + n;
  if (sig < 0) return;
  if (sig >= PASOS.length) { terminar(); return; }
  activa.paso = sig;
  mostrar();
}

async function terminar(destino) {
  if (!activa) return;
  activa.capa.remove();
  window.removeEventListener('resize', recolocar);
  document.removeEventListener('keydown', teclado);
  activa = null;
  await guardarAjuste('guiaVista', true);
  if (destino) ir(destino);
}

function mostrar() {
  const p = PASOS[activa.paso];
  const cuerpo = activa.capa.querySelector('.guia-cuerpo');
  const sinCuentas = !datos.cuentas.length;
  cuerpo.innerHTML = `
    <div class="guia-paso">${activa.paso + 1} de ${PASOS.length}</div>
    <div class="guia-titulo">${esc(p.titulo)}</div>
    <div class="guia-texto">${p.texto}</div>
    <div class="guia-botones">
      ${p.final ? '' : '<button class="guia-saltar" data-g="saltar">Saltar guía</button>'}
      <span style="flex-grow:1"></span>
      ${activa.paso > 0 ? '<button class="b3d bs" data-g="atras">Atrás</button>' : ''}
      ${p.final
        ? (sinCuentas ? '<button class="b3d bp" data-g="cuentas">Crear mis cuentas</button>' : '<button class="b3d bp" data-g="fin">Empezar</button>')
        : `<button class="b3d bp" data-g="sig">${activa.paso === 0 ? 'Empezar' : 'Siguiente'}</button>`}
    </div>`;
  cuerpo.querySelectorAll('[data-g]').forEach((b) => {
    b.onclick = () => ({
      saltar: () => terminar(),
      atras: () => mover(-1),
      sig: () => mover(1),
      fin: () => terminar(),
      cuentas: () => terminar('#/cuentas'),
    }[b.dataset.g]());
  });

  const el = p.donde ? document.querySelector(p.donde) : null;
  // Si lo iluminado está dentro de la página (no en el menú fijo), llevarlo a la vista
  if (el && !el.closest('.menu-abajo')) el.scrollIntoView({ block: 'center', behavior: 'instant' });
  recolocar();
  const sig = cuerpo.querySelector('[data-g="sig"], [data-g="fin"], [data-g="cuentas"]');
  if (sig) sig.focus({ preventScroll: true });
}

function recolocar() {
  if (!activa) return;
  const p = PASOS[activa.paso];
  const luz = activa.capa.querySelector('.guia-luz');
  const globo = activa.capa.querySelector('.guia-globo');
  const flecha = activa.capa.querySelector('.guia-flecha');
  const el = p.donde ? document.querySelector(p.donde) : null;
  const ancho = window.innerWidth;
  const alto = window.innerHeight;

  if (!el) {
    // Sin parte que iluminar: ventana al centro
    luz.style.cssText = `left:${ancho / 2}px;top:${alto / 2}px;width:0;height:0;`;
    flecha.hidden = true;
    globo.style.left = '';
    globo.style.top = `${Math.max(16, alto / 2 - globo.offsetHeight / 2)}px`;
    globo.classList.add('centro');
    return;
  }
  globo.classList.remove('centro');
  const r = el.getBoundingClientRect();
  const m = 6; // margen alrededor de lo iluminado
  luz.style.cssText = `left:${r.left - m}px;top:${r.top - m}px;width:${r.width + m * 2}px;height:${r.height + m * 2}px;`;

  // La ventanita va debajo si hay espacio; si no, arriba
  const g = globo.getBoundingClientRect();
  const abajo = r.bottom + m + 14 + g.height < alto - 8;
  const top = abajo ? r.bottom + m + 14 : r.top - m - 14 - g.height;
  globo.style.top = `${Math.max(8, top)}px`;
  flecha.hidden = false;
  flecha.className = `guia-flecha ${abajo ? 'arriba' : 'abajo'}`;
  const centro = r.left + r.width / 2;
  const izq = g.left;
  flecha.style.left = `${Math.min(Math.max(centro - izq - 8, 18), g.width - 34)}px`;
}

// ¿Toca mostrarla sola? (la primera vez que se llega a Inicio)
export function guiaPendiente() {
  return !datos.ajustes.guiaVista && !activa && !esperando;
}
