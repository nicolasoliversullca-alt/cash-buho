// =========================================================
// Ajustes (versión sencilla de la Etapa 1)
// Respaldo, reparto 20/50/30, diezmo, ahorro inicial, categorías
// e instalar la app. Los estilos (colores, fondo) vienen después.
// =========================================================

import { datos, guardarAjuste, borrar } from '../db.js';
import { bs, leerMonto, montoParaCasilla } from '../dinero.js';
import { cabecera, menuInferior, icono, esc, confirmar, aviso, marcarError, $ } from '../ui.js';
import { nav } from '../nav.js';
import { exportarRespaldo, elegirArchivoParaImportar, textoUltimoRespaldo } from '../respaldo.js';
import { iniciarGuia } from '../guia.js';
import { GRUPOS, valor, cambiarLetra, restablecerLetras, sonLasNormales } from '../letras.js';
import { sePuedeInstalar, instalar, yaEstaInstalada, esIPhone, alCambiarInstalable } from '../instalar.js';
import { hojaTipo } from './gasto.js';
import { hojaCasilla } from './ingreso.js';
import { VERSION_APP } from '../version.js';

let dejarDeEscuchar = null;

export function pintar(raiz) {
  const r = datos.ajustes.reparto;
  raiz.innerHTML = `
  <div class="pantalla">
    ${cabecera()}
    <div>
      <div class="sub" style="font-weight:600;color:var(--tinta)">Ajustes</div>
      <div style="font-size:calc(26px * var(--e-tit));font-weight:700">Tu app</div>
    </div>

    <div class="glass tarjeta">
      <div class="fila-ajuste">
        <div class="txt"><div class="h-peq">Mi cuenta</div><div class="sub">Tus datos, PIN y bloquear la app. La app tiene un solo usuario: tú.</div></div>
        <a href="#/perfil" class="b3d bp">${icono('persona')}Mi perfil</a>
      </div>
    </div>

    <div class="glass tarjeta">
      <div class="cabeza-grupo">
        <div class="ico azul">${icono('respaldo', { color: '#fff' })}</div>
        <div class="n">Respaldo</div>
      </div>
      <div class="texto">Tus datos viven solo en este celular. Guarda un respaldo cada 2 semanas
        (en Drive, en tu correo o enviándotelo por WhatsApp) para no perderlos.</div>
      <div class="sub" style="font-weight:600">${textoUltimoRespaldo()}</div>
      <div class="dos">
        <button class="b3d bp" id="exportar" style="font-size:calc(14px * var(--e-bot))">${icono('descargar', { grosor: 2.2 })}Exportar respaldo</button>
        <button class="b3d bs bsec" id="importar" style="font-size:calc(14px * var(--e-bot))">${icono('subir', { grosor: 2.2 })}Importar respaldo</button>
      </div>
    </div>

    <form class="glass tarjeta" id="f-reparto" novalidate>
      <div class="h-peq">Reparto de cada ingreso</div>
      <div class="ayuda">Primero el ahorro, luego necesidades y gustos. Los tres deben sumar 100%.</div>
      <div class="tres">
        <label class="lbl"><span><span class="punto ahorro"></span> Ahorro %</span><input class="inp" name="ahorro" inputmode="numeric" value="${r.ahorro}" maxlength="3"></label>
        <label class="lbl"><span><span class="punto necesidad"></span> Necesid. %</span><input class="inp" name="necesidades" inputmode="numeric" value="${r.necesidades}" maxlength="3"></label>
        <label class="lbl"><span><span class="punto gusto"></span> Gustos %</span><input class="inp" name="gustos" inputmode="numeric" value="${r.gustos}" maxlength="3"></label>
      </div>
      <div class="sub" id="suma"></div>
      <button class="b3d bp" type="submit" style="min-height:46px;font-size:calc(14px * var(--e-bot))">${icono('ok', { grosor: 2.4 })}Guardar reparto</button>
    </form>

    <div class="glass tarjeta">
      <div class="fila-ajuste">
        <div class="ico verde">${icono('corazon', { color: '#fff' })}</div>
        <div class="txt"><div class="h-peq">Diezmo y ofrendas</div>
          <div class="sub">Al guardar un ingreso, ofrecer el acceso rápido "Registrar diezmo y ofrendas".</div></div>
        <label class="interruptor"><input type="checkbox" id="diezmo" ${datos.ajustes.ofrecerDiezmo ? 'checked' : ''} aria-label="Ofrecer registrar diezmo y ofrendas"><span></span></label>
      </div>
    </div>

    <form class="glass tarjeta" id="f-ahorro" novalidate>
      <div class="cabeza-grupo">
        <div class="ico marron">${icono('candado', { color: '#fff' })}</div>
        <div class="n">Ahorro que ya tenías</div>
      </div>
      <div class="ayuda">El dinero que ya tenías ahorrado cuando empezaste a usar la app.
        Se suma a tu "Ahorro apartado". Lo que ahorres desde ahora se suma solo.</div>
      <div style="display:flex;gap:10px">
        <input class="inp" name="ahorro" inputmode="decimal" value="${montoParaCasilla(datos.ajustes.ahorroInicial)}" placeholder="0" style="flex-grow:1">
        <button class="b3d bp" type="submit" style="min-height:46px;font-size:calc(14px * var(--e-bot))">Guardar</button>
      </div>
    </form>

    <div class="glass tarjeta">
      <div class="cabeza-grupo">
        <div class="ico morado">${icono('categorias', { color: '#fff' })}</div>
        <div class="n">Mis categorías</div>
      </div>
      <div class="h-peq">Tipos de gasto</div>
      <div class="chips">
        ${datos.tipos.filter((t) => !t.oculto).map((t) => `
          <span class="bs etiqueta-quitar"><span class="punto ${t.grupo}"></span>${esc(t.nombre)}
            ${t.fijo ? '<span class="fijo">fijo</span>' : `<button data-quitar-tipo="${t.id}" aria-label="Quitar ${esc(t.nombre)}">×</button>`}
          </span>`).join('')}
        <button class="b3d chip add" id="nuevo-tipo">+ Agregar tipo</button>
      </div>
      <div class="h-peq" style="margin-top:6px">Casillas de ingresos ordinarios</div>
      <div class="chips">
        ${datos.casillas.map((c) => `
          <span class="bs etiqueta-quitar">${esc(c.nombre)}
            <button data-quitar-casilla="${c.id}" aria-label="Quitar ${esc(c.nombre)}">×</button>
          </span>`).join('')}
        <button class="b3d chip add" id="nueva-casilla">+ Agregar casilla</button>
      </div>
      <div class="ayuda">Quitar un tipo o una casilla no borra los movimientos que ya guardaste.</div>
    </div>

    <div class="glass tarjeta">
      <div class="cabeza-grupo">
        <div class="ico morado">${icono('libro', { color: '#fff' })}</div>
        <div class="n">Guía de la app</div>
      </div>
      <div class="texto">Un recorrido corto que explica para qué sirve cada parte de Cash-Búho.</div>
      <button class="b3d bs bsec" id="ver-guia" style="min-height:46px;font-size:calc(14px * var(--e-bot))">Ver la guía otra vez</button>
    </div>

    <div class="glass tarjeta" id="tarjeta-letras"></div>

    <div class="glass tarjeta" id="tarjeta-instalar"></div>

    <div class="sub centro" style="margin-top:4px">Cash-Búho · versión ${VERSION_APP}</div>
  </div>
  ${menuInferior('ajustes')}`;

  conectar(raiz);
}

export function salir() {
  if (dejarDeEscuchar) dejarDeEscuchar();
  dejarDeEscuchar = null;
}

// ---------- Tamaño de letra ----------
// Tamaño de la muestra de cada grupo (el mismo que usa la app)
const MUESTRA = { tit: 'calc(20px * var(--e-tit));font-weight:700', mon: 'calc(15px * var(--e-mon));font-weight:700', txt: 'calc(13px * var(--e-txt))', bot: 'calc(15px * var(--e-bot));font-weight:600' };

function controlLetra(clave, texto, minimo, maximo, pct) {
  return `
  <div class="control-letra">
    <button type="button" class="b3d bs" data-letra="${clave}" data-dir="-1" ${minimo ? 'disabled' : ''} aria-label="Achicar ${texto}">A−</button>
    <span class="pct">${pct}</span>
    <button type="button" class="b3d bs" data-letra="${clave}" data-dir="1" ${maximo ? 'disabled' : ''} aria-label="Agrandar ${texto}">A+</button>
  </div>`;
}

function pintarLetras(raiz) {
  const t = $(raiz, '#tarjeta-letras');
  const todasMin = GRUPOS.every((g) => valor(g.clave) === g.min);
  const todasMax = GRUPOS.every((g) => valor(g.clave) === g.max);
  t.innerHTML = `
    <div class="cabeza-grupo">
      <div class="ico azul" style="color:#fff;font-weight:800;font-size:15px">Aa</div>
      <div class="n">Tamaño de letra</div>
    </div>
    <div class="texto">Agranda o achica las letras de la app. Elige cuáles cambiar.</div>
    <div>
      <div class="fila-letra">
        <div class="txt"><div class="h-peq">Todas las letras</div><div class="sub">Cambia los 4 grupos a la vez</div></div>
        ${controlLetra('todas', 'todas las letras', todasMin, todasMax, '')}
      </div>
      ${GRUPOS.map((g) => `
      <div class="fila-letra">
        <div class="txt"><div class="sub">${g.nombre}</div><div class="muestra" style="font-size:${MUESTRA[g.clave]}">${g.ejemplo}</div></div>
        ${controlLetra(g.clave, g.nombre.toLowerCase(), valor(g.clave) === g.min, valor(g.clave) === g.max, valor(g.clave) + '%')}
      </div>`).join('')}
    </div>
    <button type="button" class="b3d bs bsec" id="letras-normal" style="min-height:44px;font-size:calc(14px * var(--e-bot))" ${sonLasNormales() ? 'disabled' : ''}>Volver al tamaño normal</button>
    <div class="ayuda">Hay un límite para que las letras no se salgan del diseño. 100% es el tamaño original.</div>`;
  t.querySelectorAll('[data-letra]').forEach((b) => {
    b.onclick = async () => {
      if (await cambiarLetra(b.dataset.letra, Number(b.dataset.dir))) pintarLetras(raiz);
      const mismo = t.querySelector(`[data-letra="${b.dataset.letra}"][data-dir="${b.dataset.dir}"]`);
      if (mismo && !mismo.disabled) mismo.focus();
    };
  });
  $(t, '#letras-normal').onclick = async () => { await restablecerLetras(); pintarLetras(raiz); aviso('Letras en tamaño normal ✓'); };
}

function pintarInstalar(raiz) {
  const t = $(raiz, '#tarjeta-instalar');
  if (!t) return;
  let cuerpo;
  if (yaEstaInstalada()) {
    cuerpo = '<div class="texto">✓ Ya estás usando la app instalada. Funciona sin internet.</div>';
  } else if (sePuedeInstalar()) {
    cuerpo = `<div class="texto">Instálala para abrirla como una app normal, desde tu pantalla de inicio, incluso sin internet.</div>
      <button class="b3d bp" id="instalar">${icono('instalar')}Instalar Cash-Búho</button>`;
  } else if (esIPhone()) {
    cuerpo = `<div class="texto">En iPhone: abre esta página en <b>Safari</b>, toca el botón <b>Compartir</b>
      (el cuadrado con la flecha hacia arriba) y elige <b>"Agregar a pantalla de inicio"</b>.</div>`;
  } else {
    cuerpo = `<div class="texto">En Android: abre el menú de Chrome (los 3 puntos) y elige <b>"Instalar app"</b>
      o <b>"Agregar a la pantalla principal"</b>. En la PC: el ícono de instalar aparece a la derecha de la barra de direcciones.</div>`;
  }
  t.innerHTML = `
    <div class="cabeza-grupo">
      <div class="ico verde">${icono('instalar', { color: '#fff' })}</div>
      <div class="n">Instalar la app</div>
    </div>${cuerpo}`;
  const b = $(t, '#instalar');
  if (b) b.onclick = async () => { if (await instalar()) aviso('¡Instalada! ✓'); pintarInstalar(raiz); };
}

function conectar(raiz) {
  $(raiz, '#ver-guia').onclick = () => iniciarGuia();
  pintarLetras(raiz);
  pintarInstalar(raiz);
  salir();
  dejarDeEscuchar = alCambiarInstalable(() => pintarInstalar(raiz));

  $(raiz, '#exportar').onclick = async () => { if (await exportarRespaldo()) nav.refrescar(); };
  $(raiz, '#importar').onclick = async () => { if (await elegirArchivoParaImportar()) nav.refrescar(); };

  // Reparto
  const fr = $(raiz, '#f-reparto');
  const suma = $(raiz, '#suma');
  const mostrarSuma = () => {
    const s = ['ahorro', 'necesidades', 'gustos'].reduce((a, k) => a + (Number(fr[k].value) || 0), 0);
    suma.innerHTML = s === 100 ? 'Suma: 100% ✓' : `<span style="color:var(--rojo);font-weight:700">Suma: ${s}% (debe ser 100%)</span>`;
  };
  fr.addEventListener('input', mostrarSuma);
  mostrarSuma();
  fr.onsubmit = async (e) => {
    e.preventDefault();
    const nuevo = {};
    for (const k of ['ahorro', 'necesidades', 'gustos']) {
      const v = Number(fr[k].value);
      if (!Number.isInteger(v) || v < 0 || v > 100) return marcarError(fr[k], 'Escribe un número entero de 0 a 100.');
      nuevo[k] = v;
    }
    if (nuevo.ahorro + nuevo.necesidades + nuevo.gustos !== 100) return marcarError(fr.ahorro, 'Los tres porcentajes deben sumar 100%.');
    if (nuevo.ahorro < 10) {
      const ok = await confirmar('"Guarda al menos una parte de todo lo que ganas." Un ahorro menor al 10% es muy poco. ¿Guardar igual?', { si: 'Guardar igual' });
      if (!ok) return;
    }
    await guardarAjuste('reparto', nuevo);
    aviso('Reparto guardado ✓');
  };

  $(raiz, '#diezmo').onchange = async (e) => {
    await guardarAjuste('ofrecerDiezmo', e.target.checked);
    aviso(e.target.checked ? 'Se ofrecerá al guardar un ingreso' : 'Ya no se ofrecerá');
  };

  const fa = $(raiz, '#f-ahorro');
  fa.onsubmit = async (e) => {
    e.preventDefault();
    const v = fa.ahorro.value.trim() ? leerMonto(fa.ahorro.value) : 0;
    if (v == null) return marcarError(fa.ahorro, 'Escribe un número. Ej.: 1.500 o 1500,50');
    await guardarAjuste('ahorroInicial', v);
    aviso(`Ahorro que ya tenías: ${bs(v)} ✓`);
  };

  $(raiz, '#nuevo-tipo').onclick = () => hojaTipo(() => nav.refrescar());
  $(raiz, '#nueva-casilla').onclick = () => hojaCasilla(() => nav.refrescar());
  raiz.querySelectorAll('[data-quitar-tipo]').forEach((b) => {
    b.onclick = async () => {
      const t = datos.tipos.find((x) => x.id === b.dataset.quitarTipo);
      if (await confirmar(`¿Quitar el tipo de gasto <b>${esc(t.nombre)}</b>?`, { si: 'Quitar', peligro: true })) {
        await borrar('tipos', t.id);
        nav.refrescar();
      }
    };
  });
  raiz.querySelectorAll('[data-quitar-casilla]').forEach((b) => {
    b.onclick = async () => {
      const c = datos.casillas.find((x) => x.id === b.dataset.quitarCasilla);
      if (await confirmar(`¿Quitar la casilla <b>${esc(c.nombre)}</b>?`, { si: 'Quitar', peligro: true })) {
        await borrar('casillas', c.id);
        nav.refrescar();
      }
    };
  });
}

