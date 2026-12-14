// =========================================================
// ui.js · Piezas que se repiten en todas las pantallas
// (íconos, cabecera con logo, menú de abajo, ventanas y avisos)
// =========================================================

import { datos } from './db.js';

// Evita que un texto escrito por la persona se interprete como código
export function esc(texto) {
  return String(texto ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---------- Íconos (copiados del diseño de Delfín) ----------
const trazos = {
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  volver: '<path d="M15 18l-6-6 6-6"/>',
  inicio: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M10 21v-6h4v6"/>',
  agenda: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  cuentas: '<path d="M3 7a2 2 0 0 1 2-2h13v4"/><rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="16.5" cy="13.5" r="1.5"/>',
  resumen: '<path d="M21 12A9 9 0 1 1 12 3v9z"/><path d="M15 3.5A9 9 0 0 1 20.5 9H15z"/>',
  ajustes: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  ojo: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  ojoNo: '<path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 3.9M6.6 6.6C3.8 8.4 2 12 2 12s4 7 10 7c1.6 0 3-.4 4.3-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  candado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  efectivo: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>',
  banco: '<path d="M3 10 12 4l9 6"/><path d="M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM18 18h3v3h-3z"/>',
  ingreso: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 21h16"/>',
  gasto: '<path d="M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  alerta: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  ok: '<path d="M5 12l5 5 9-10"/>',
  cerrar: '<path d="M18 6 6 18M6 6l12 12"/>',
  basura: '<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/>',
  pasar: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  estrella: '<path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z"/>',
  respaldo: '<path d="M7 18a5 5 0 0 1-.5-10A6 6 0 0 1 18 7.5 4.5 4.5 0 0 1 17.5 18z"/><path d="M12 11v6M9.5 13.5 12 11l2.5 2.5"/>',
  descargar: '<path d="M12 3v12"/><path d="M7 10l5 5 5-5"/><path d="M4 21h16"/>',
  subir: '<path d="M12 21V9"/><path d="M7 14l5-5 5 5"/><path d="M4 3h16"/>',
  seguridad: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  categorias: '<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  persona: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  salir: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
  corazon: '<path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6C19 16.5 12 21 12 21z"/>',
  instalar: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M12 7v7M9 11l3 3 3-3M10 18h4"/>',
  libro: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4z"/><path d="M20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>',
  campana: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10 21a2 2 0 0 0 4 0"/>',
  izquierda: '<path d="M15 18l-6-6 6-6"/>',
  derecha: '<path d="M9 18l6-6-6-6"/>',
  grafico: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  tabla: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18"/>',
  deudas: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2"/><path d="M9 10h6M9 14h6M9 18h3"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
};

export function icono(nombre, { color = 'currentColor', grosor = 2, tam = 18 } = {}) {
  return `<svg aria-hidden="true" width="${tam}" height="${tam}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${grosor}" stroke-linecap="round" stroke-linejoin="round">${trazos[nombre] || ''}</svg>`;
}

// Ícono de color de cada tipo de cuenta
export const ICONO_CUENTA = {
  efectivo: { icono: 'efectivo', color: 'verde' },
  banco: { icono: 'banco', color: 'azul' },
  qr: { icono: 'qr', color: 'morado' },
};

// ---------- Cabecera con el logo y el botón de menú ----------
export function cabecera() {
  return `
  <header class="cabecera" aria-label="Cash-Búho">
    <div class="logo3d"><img src="img/logo.png" alt="Logo de Cash-Búho" width="287" height="180"></div>
    <button class="b3d bs boton-cuadro" data-accion="menu" aria-label="Abrir menú">${icono('menu', { grosor: 2.4, tam: 22 })}</button>
  </header>`;
}

export function tituloVolver(titulo, subtitulo = '', destino = '#/inicio') {
  return `
  <div class="titulo-volver">
    <a href="${destino}" class="b3d bs boton-cuadro" aria-label="Volver">${icono('volver', { grosor: 2.2 })}</a>
    <div style="flex-grow:1;min-width:0">
      <div class="t">${esc(titulo)}</div>
      ${subtitulo ? `<div class="sub">${subtitulo}</div>` : ''}
    </div>
  </div>`;
}

// ---------- Menú de abajo ----------
export function menuInferior(activo) {
  const items = [
    ['inicio', 'Inicio', '#/inicio'],
    ['agenda', 'Agenda', '#/agenda'],
    ['cuentas', 'Cuentas', '#/cuentas'],
    ['resumen', 'Resumen', '#/resumen'],
    ['ajustes', 'Ajustes', '#/ajustes'],
  ];
  return `
  <div class="menu-abajo">
    <nav class="glass" aria-label="Menú principal">
      ${items.map(([id, texto, href]) => `
        <a href="${href}" ${id === activo ? 'aria-current="page"' : ''}>${icono(id)}${texto}</a>`).join('')}
    </nav>
  </div>`;
}

// Iniciales del nombre para el cuadro verde ("Tu Nombre" → "TN")
export function iniciales(nombre) {
  const partes = String(nombre || '').trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return '•';
  return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
}

// ---------- Ventana que sube desde abajo ("hoja") ----------
// Devuelve el elemento de la hoja. "cerrar()" la quita.
export function abrirHoja({ titulo, contenido, alAbrir, alCerrar }) {
  const capas = document.getElementById('capas');
  const velo = document.createElement('div');
  velo.className = 'velo';
  velo.innerHTML = `
    <div class="hoja" role="dialog" aria-modal="true" aria-label="${esc(titulo)}">
      <div class="agarre" aria-hidden="true"></div>
      <div class="cabeza">
        <div class="t">${esc(titulo)}</div>
        <button class="b3d bs cerrar" data-cerrar aria-label="Cerrar">${icono('cerrar', { grosor: 2.2 })}</button>
      </div>
      ${contenido}
    </div>`;
  const hoja = velo.querySelector('.hoja');
  let cerrada = false;
  const cerrar = () => {
    if (cerrada) return;
    cerrada = true;
    velo.remove();
    document.removeEventListener('keydown', teclado);
    if (alCerrar) alCerrar();
  };
  const teclado = (e) => { if (e.key === 'Escape') cerrar(); };
  velo.addEventListener('click', (e) => {
    if (e.target === velo || e.target.closest('[data-cerrar]')) cerrar();
  });
  document.addEventListener('keydown', teclado);
  capas.appendChild(velo);
  hoja.cerrar = cerrar;
  if (alAbrir) alAbrir(hoja, cerrar);
  const primero = hoja.querySelector('input:not([type=hidden]):not([disabled]), select, textarea');
  if (primero && !matchMedia('(pointer: coarse)').matches) primero.focus();
  return hoja;
}

// Los montos grandes (Disponible, tarjetas de cuentas, cuadritos de totales) van en UNA línea.
// Si un número no cabe (por ser muy largo o por letras grandes), se achica solo un poco.
export function encogerMontos(raiz = document) {
  for (const el of raiz.querySelectorAll('.oscuro .grande, .mini-cuenta .m, .stat .m')) {
    el.style.fontSize = '';
    if (!el.clientWidth) continue;
    let tam = parseFloat(getComputedStyle(el).fontSize);
    const minimo = tam * 0.55;
    while (el.scrollWidth > el.clientWidth + 1 && tam > minimo) {
      tam -= 1;
      el.style.fontSize = `${tam}px`;
    }
  }
}

export function cerrarHojas() {
  document.querySelectorAll('#capas .velo').forEach((v) => v.remove());
}

// Pregunta Sí/No con una ventana bonita. Devuelve true o false.
export function confirmar(mensaje, { titulo = '¿Estás seguro?', si = 'Sí', no = 'Cancelar', peligro = false } = {}) {
  return new Promise((resolver) => {
    let respondio = false;
    abrirHoja({
      titulo,
      contenido: `
        <div class="texto">${mensaje}</div>
        <div class="botones">
          <button class="b3d bs bsec" data-no>${esc(no)}</button>
          <button class="b3d ${peligro ? 'bpeligro' : 'bp'}" data-si>${esc(si)}</button>
        </div>`,
      alAbrir(hoja, cerrar) {
        hoja.querySelector('[data-si]').onclick = () => { respondio = true; resolver(true); cerrar(); };
        hoja.querySelector('[data-no]').onclick = () => cerrar();
      },
      alCerrar() { if (!respondio) resolver(false); },
    });
  });
}

// Mensaje corto que aparece unos segundos
export function aviso(texto, { error = false, segundos = 2.6 } = {}) {
  document.querySelectorAll('.aviso-flotante').forEach((x) => x.remove());
  const el = document.createElement('div');
  el.className = 'aviso-flotante' + (error ? ' error' : '');
  el.setAttribute('role', 'status');
  el.textContent = texto;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), segundos * 1000);
}

// Muestra el monto o lo tapa si la persona tocó el ojo
export function montoVisible(html) {
  return datos.ajustes.ocultarMontos ? `<span class="oculto-monto">${html}</span>` : html;
}

// Atajo para buscar dentro de un elemento
export const $ = (raiz, sel) => raiz.querySelector(sel);
export const $$ = (raiz, sel) => [...raiz.querySelectorAll(sel)];

// Marca una casilla en rojo, la enfoca y explica el problema
export function marcarError(campo, texto) {
  if (campo) {
    campo.classList.add('invalido');
    campo.focus();
    campo.addEventListener('input', () => campo.classList.remove('invalido'), { once: true });
  }
  aviso(texto, { error: true, segundos: 3.5 });
  return false;
}
