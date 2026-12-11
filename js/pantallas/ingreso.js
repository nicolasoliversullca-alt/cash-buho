// =========================================================
// Nuevo ingreso · con el reparto 20 / 50 / 30
//
// Al guardar un ingreso ordinario, la app lo reparte:
// primero el AHORRO (20%), luego NECESIDADES (50%) y GUSTOS (30%).
// Cada parte se deposita en la cuenta que la persona elige.
// Los porcentajes se cambian en Ajustes.
// =========================================================

import { datos, guardar, guardarAjuste, borrar } from '../db.js';
import { bs, leerMonto, montoParaCasilla, repartir, hoy, NOMBRES_PARTE } from '../dinero.js';
import { cabecera, tituloVolver, menuInferior, icono, esc, abrirHoja, confirmar, aviso, marcarError, $ } from '../ui.js';
import { ir } from '../nav.js';
import { hojaCuenta } from './cuentas.js';

const COLOR_PARTE = { ahorro: 'var(--g-ahorro)', necesidades: 'var(--g-necesidad)', gustos: 'var(--g-gusto)' };

let st = null; // lo que la persona va llenando en esta pantalla

export function pintar(raiz, params) {
  // Si venimos con ?id=..., estamos editando un ingreso que ya existe
  const original = params.id ? datos.movimientos.find((m) => m.id === params.id && m.clase === 'ingreso') : null;
  if (!st || st.idPantalla !== (params.id || 'nuevo')) st = estadoInicial(original);
  dibujar(raiz, original);
}

// Al salir de la pantalla se olvida lo que estaba a medio llenar
export function salir() { st = null; }

function estadoInicial(m) {
  const ultimas = datos.ajustes.ultimasCuentasReparto || {};
  const primera = datos.cuentas[0]?.id || '';
  const cuentaValida = (id) => (datos.cuentas.some((c) => c.id === id) ? id : primera);
  if (m) {
    const porGrupo = Object.fromEntries(m.partes.map((p) => [p.grupo, p.cuentaId]));
    return {
      idPantalla: m.id,
      subtipo: m.subtipo,
      casillaId: m.casillaId || null,
      nombreExtra: m.subtipo === 'extraordinario' ? m.nombre : '',
      monto: montoParaCasilla(m.monto),
      fecha: m.fecha,
      dePartede: m.dePartede || '',
      descripcion: m.descripcion || '',
      modo: m.modo || 'repartir',
      reparto: m.reparto || datos.ajustes.reparto,
      cuentas: {
        ahorro: cuentaValida(porGrupo.ahorro),
        necesidades: cuentaValida(porGrupo.necesidades || porGrupo.ahorro),
        gustos: cuentaValida(porGrupo.gustos || porGrupo.ahorro),
      },
    };
  }
  return {
    idPantalla: 'nuevo',
    subtipo: 'ordinario',
    casillaId: datos.casillas[0]?.id || null,
    nombreExtra: '',
    monto: '',
    fecha: hoy(),
    dePartede: '',
    descripcion: '',
    modo: null, // solo para extraordinarios: 'repartir' o 'ahorro' (lo elige la persona)
    reparto: datos.ajustes.reparto,
    cuentas: {
      ahorro: cuentaValida(ultimas.ahorro),
      necesidades: cuentaValida(ultimas.necesidades),
      gustos: cuentaValida(ultimas.gustos),
    },
  };
}

function dibujar(raiz, original) {
  const esOrd = st.subtipo === 'ordinario';
  const casilla = datos.casillas.find((c) => c.id === st.casillaId);
  const nombreDetalle = esOrd ? (casilla ? casilla.nombre : '') : st.nombreExtra;
  const r = st.reparto;

  raiz.innerHTML = `
  <div class="pantalla">
    ${cabecera()}
    ${tituloVolver(original ? 'Editar ingreso' : 'Nuevo ingreso')}

    ${original ? '' : `
    <div class="glass tabs">
      <a href="#/gasto">${icono('gasto', { grosor: 2.2 })}Gasto</a>
      <button class="b3d bs activo" style="color:var(--verde-osc)">${icono('ingreso', { grosor: 2.2 })}Ingreso</button>
    </div>`}

    <div class="dos">
      <button class="b3d grp ${esOrd ? 'sel' : 'bs'}" data-subtipo="ordinario">
        <span class="a">${icono('pasar')}Ordinarios</span><span class="b">Llegan siempre</span>
      </button>
      <button class="b3d grp ${!esOrd ? 'sel' : 'bs'}" data-subtipo="extraordinario">
        <span class="a">${icono('estrella')}Extraordinarios</span><span class="b">De vez en cuando</span>
      </button>
    </div>

    ${esOrd ? `
    <div class="glass tarjeta">
      <div style="display:flex;justify-content:space-between;align-items:baseline">
        <div class="h-peq">Casillas de ingresos ordinarios</div>
        <div class="sub">${datos.casillas.length} ${datos.casillas.length === 1 ? 'casilla' : 'casillas'}</div>
      </div>
      ${datos.casillas.length ? '' : `<div class="ayuda">Crea una casilla por cada ingreso que recibes siempre.
        Ej.: <b>Sueldo</b>, <b>Pensión</b>, <b>Alquiler cobrado</b>. Así la próxima vez solo la eliges.</div>`}
      <div class="chips">
        ${datos.casillas.map((c) => `<button class="b3d chip ${c.id === st.casillaId ? 'sel' : 'bs'}" data-casilla="${c.id}">${esc(c.nombre)}</button>`).join('')}
        <button class="b3d chip add" id="agregar-casilla">+ Agregar casilla</button>
      </div>
    </div>` : `
    <div class="glass tarjeta">
      <label class="lbl">¿Qué ingreso es?
        <input class="inp" data-campo="nombreExtra" maxlength="40" value="${esc(st.nombreExtra)}" placeholder="Ej.: Aguinaldo, Regalo, Venta de algo">
      </label>
    </div>`}

    <div class="glass tarjeta" style="gap:12px">
      <div class="h-peq">Detalles${nombreDetalle ? ' · ' + esc(nombreDetalle) : ''}</div>
      <label class="lbl">Monto (Bs)
        <input class="inp monto" data-campo="monto" inputmode="decimal" value="${esc(st.monto)}" placeholder="0">
      </label>
      <div class="dos">
        <label class="lbl">Fecha<input class="inp" type="date" data-campo="fecha" value="${st.fecha}"></label>
        <label class="lbl">De parte de<input class="inp" data-campo="dePartede" maxlength="40" value="${esc(st.dePartede)}" placeholder="Ej.: Empresa"></label>
      </div>
      <label class="lbl">Descripción (opcional)
        <textarea class="inp" data-campo="descripcion" maxlength="200" placeholder="Ej.: Sueldo de noviembre">${esc(st.descripcion)}</textarea>
      </label>
    </div>

    ${datos.cuentas.length ? repartoHTML(esOrd, r) : `
    <div class="glass tarjeta">
      <div class="h-peq">Reparto y depósito</div>
      <div class="texto">Para guardar un ingreso, primero crea la cuenta donde lo vas a recibir
        (tu billetera, tu banco o tu QR).</div>
      <button class="b3d add ancho" id="crear-cuenta">+ Crear una cuenta</button>
    </div>`}

    <button class="b3d bp" id="guardar">${icono('ok', { grosor: 2.4 })}Guardar ingreso</button>
    ${original ? `<button class="b3d bpeligro" id="eliminar">${icono('basura')}Eliminar este ingreso</button>` : ''}
  </div>
  ${menuInferior('inicio')}`;

  conectar(raiz, original);
}

function repartoHTML(esOrd, r) {
  // Ingresos extraordinarios: la persona elige qué hacer con cada uno
  // (la regla general todavía no está decidida; ver CLAUDE.md)
  if (!esOrd && !st.modo) {
    return `
    <div class="glass tarjeta">
      <div class="h-peq">¿Qué hacemos con este ingreso?</div>
      <div class="opciones-reparto">
        <button class="b3d bs opcion" data-modo="repartir"><input type="radio" tabindex="-1"><span><b>Repartirlo</b> como un ingreso ordinario: ${r.ahorro}% ahorro, ${r.necesidades}% necesidades y ${r.gustos}% gustos.</span></button>
        <button class="b3d bs opcion" data-modo="ahorro"><input type="radio" tabindex="-1"><span><b>Todo al ahorro.</b> Se guarda completo como ahorro apartado.</span></button>
      </div>
    </div>`;
  }
  const partes = !esOrd && st.modo === 'ahorro'
    ? [['ahorro', 100]]
    : [['ahorro', r.ahorro], ['necesidades', r.necesidades], ['gustos', r.gustos]];
  return `
  <div class="glass tarjeta">
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
      <div class="h-peq">Reparto y depósito</div>
      ${!esOrd ? `<button class="sub" id="cambiar-modo" style="text-decoration:underline">Cambiar</button>` : ''}
    </div>
    <div class="texto">${partes.length > 1
      ? 'Primero se aparta el ahorro. Elige en qué cuenta se deposita cada parte.'
      : 'Todo este ingreso se suma a tu ahorro apartado. Elige en qué cuenta se deposita.'}</div>
    <div>
      ${partes.map(([grupo, pct]) => `
      <div class="parte">
        <span class="punto grande" style="background:${COLOR_PARTE[grupo]}"></span>
        <div class="txt"><div class="t1">${NOMBRES_PARTE[grupo]} ${pct}%</div><div class="t2" data-monto-parte="${grupo}">Bs 0</div></div>
        <select class="inp" data-cuenta-parte="${grupo}" aria-label="Cuenta donde se deposita ${NOMBRES_PARTE[grupo].toLowerCase()}">
          ${datos.cuentas.map((c) => `<option value="${c.id}" ${c.id === st.cuentas[grupo] ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('')}
        </select>
      </div>`).join('')}
    </div>
  </div>`;
}

// Calcula cuánto va a cada parte según el monto escrito
function calcularPartes() {
  const monto = leerMonto(st.monto) || 0;
  if (st.subtipo === 'extraordinario' && st.modo === 'ahorro') return { ahorro: monto };
  return repartir(monto, st.reparto);
}

function actualizarMontosReparto(raiz) {
  const partes = calcularPartes();
  raiz.querySelectorAll('[data-monto-parte]').forEach((el) => {
    el.textContent = bs(partes[el.dataset.montoParte] || 0);
  });
}

function conectar(raiz, original) {
  // Guardar en "st" lo que se escribe
  raiz.querySelectorAll('[data-campo]').forEach((el) => {
    el.addEventListener('input', () => {
      st[el.dataset.campo] = el.value;
      if (el.dataset.campo === 'monto') actualizarMontosReparto(raiz);
    });
  });
  raiz.querySelectorAll('[data-cuenta-parte]').forEach((el) => {
    el.onchange = () => { st.cuentas[el.dataset.cuentaParte] = el.value; };
  });
  raiz.querySelectorAll('[data-subtipo]').forEach((b) => {
    b.onclick = () => { st.subtipo = b.dataset.subtipo; dibujar(raiz, original); };
  });
  raiz.querySelectorAll('[data-casilla]').forEach((b) => {
    b.onclick = () => { st.casillaId = b.dataset.casilla; dibujar(raiz, original); };
  });
  raiz.querySelectorAll('[data-modo]').forEach((b) => {
    b.onclick = () => { st.modo = b.dataset.modo; dibujar(raiz, original); };
  });
  const cambiarModo = $(raiz, '#cambiar-modo');
  if (cambiarModo) cambiarModo.onclick = () => { st.modo = null; dibujar(raiz, original); };

  const agregarCasilla = $(raiz, '#agregar-casilla');
  if (agregarCasilla) agregarCasilla.onclick = () => hojaCasilla((c) => { st.casillaId = c.id; dibujar(raiz, original); });

  const crearCuenta = $(raiz, '#crear-cuenta');
  if (crearCuenta) crearCuenta.onclick = () => hojaCuenta({
    tipo: 'banco',
    alGuardar: (c) => {
      if (c) st.cuentas = { ahorro: c.id, necesidades: c.id, gustos: c.id };
      dibujar(raiz, original);
    },
  });

  $(raiz, '#guardar').onclick = () => guardarIngreso(raiz, original);

  const eliminar = $(raiz, '#eliminar');
  if (eliminar) eliminar.onclick = async () => {
    if (await confirmar('¿Eliminar este ingreso? Los saldos de las cuentas y el ahorro apartado vuelven a como estaban antes.', { si: 'Eliminar', peligro: true })) {
      await borrar('movimientos', original.id);
      aviso('Ingreso eliminado');
      salir();
      ir('#/inicio');
    }
  };

  actualizarMontosReparto(raiz);
}

async function guardarIngreso(raiz, original) {
  const esOrd = st.subtipo === 'ordinario';
  let nombre;
  if (esOrd) {
    const casilla = datos.casillas.find((c) => c.id === st.casillaId);
    if (!casilla) return marcarError($(raiz, '#agregar-casilla'), 'Elige o crea una casilla (ej.: Sueldo).');
    nombre = casilla.nombre;
  } else {
    nombre = st.nombreExtra.trim();
    if (!nombre) return marcarError($(raiz, '[data-campo=nombreExtra]'), 'Escribe qué ingreso es (ej.: Aguinaldo).');
  }
  const monto = leerMonto(st.monto);
  if (!monto) return marcarError($(raiz, '[data-campo=monto]'), 'Escribe el monto. Ej.: 6.000 o 6000,50');
  if (!st.fecha) return marcarError($(raiz, '[data-campo=fecha]'), 'Elige la fecha.');
  if (!datos.cuentas.length) return marcarError(null, 'Primero crea una cuenta para recibir el dinero.');
  if (!esOrd && !st.modo) return marcarError(null, 'Elige si este ingreso se reparte o va todo al ahorro.');

  const montos = calcularPartes();
  const partes = Object.entries(montos)
    .filter(([, m]) => m > 0)
    .map(([grupo, m]) => ({ grupo, monto: m, cuentaId: st.cuentas[grupo] }));

  const mov = await guardar('movimientos', {
    ...(original || {}),
    clase: 'ingreso',
    subtipo: st.subtipo,
    casillaId: esOrd ? st.casillaId : null,
    nombre,
    monto,
    fecha: st.fecha,
    dePartede: st.dePartede.trim(),
    descripcion: st.descripcion.trim(),
    modo: esOrd ? 'repartir' : st.modo,
    reparto: st.reparto,
    partes,
  });
  await guardarAjuste('ultimasCuentasReparto', { ...st.cuentas });
  salir();

  if (original) {
    aviso('Ingreso actualizado ✓');
    ir('#/inicio');
    return;
  }
  if (datos.ajustes.ofrecerDiezmo) ofrecerDiezmo(mov);
  else { aviso('Ingreso guardado ✓'); ir('#/inicio'); }
}

// Después de guardar: acceso rápido para registrar el diezmo y las ofrendas
function ofrecerDiezmo(mov) {
  let eligio = false;
  abrirHoja({
    titulo: 'Ingreso guardado ✓',
    contenido: `
      <div class="glass tarjeta" style="flex-direction:row;align-items:center;gap:12px">
        <div class="ico verde" style="width:40px;height:40px">${icono('ingreso', { color: '#fff', grosor: 2.2 })}</div>
        <div style="flex-grow:1;min-width:0">
          <div class="h-peq">${esc(mov.nombre)}</div>
          <div class="sub">${bs(mov.monto)}</div>
        </div>
      </div>
      <div class="texto">"Pagamos en primer lugar al Señor." Si quieres, registra ahora tu diezmo y tus ofrendas.</div>
      <div class="botones uno">
        <button class="b3d bp" id="diezmo">${icono('corazon')}Registrar diezmo y ofrendas</button>
        <button class="b3d bs bsec" data-cerrar>Ahora no</button>
      </div>
      <div class="ayuda centro">Puedes apagar esta pregunta en Ajustes.</div>`,
    alAbrir(hoja, cerrar) {
      $(hoja, '#diezmo').onclick = () => { eligio = true; cerrar(); ir(`#/gasto?diezmo=${mov.id}`); };
    },
    alCerrar() { if (!eligio) ir('#/inicio'); },
  });
}

// ---------- Crear una casilla de ingreso ordinario ----------
export function hojaCasilla(alGuardar) {
  abrirHoja({
    titulo: 'Nueva casilla de ingreso',
    contenido: `
      <form id="f-casilla" novalidate style="display:flex;flex-direction:column;gap:12px">
        <div class="ayuda">Una casilla es un ingreso que recibes siempre (cada mes, cada semana…).</div>
        <label class="lbl">Nombre
          <input class="inp" name="nombre" maxlength="30" placeholder="Ej.: Sueldo, Pensión, Alquiler cobrado">
        </label>
        <div class="botones uno"><button type="submit" class="b3d bp">${icono('ok', { grosor: 2.4 })}Crear casilla</button></div>
      </form>`,
    alAbrir(hoja, cerrar) {
      const form = $(hoja, '#f-casilla');
      form.onsubmit = async (e) => {
        e.preventDefault();
        const nombre = form.nombre.value.trim();
        if (!nombre) return marcarError(form.nombre, 'Escribe el nombre de la casilla.');
        if (datos.casillas.some((c) => c.nombre.toLowerCase() === nombre.toLowerCase())) return marcarError(form.nombre, 'Ya tienes una casilla con ese nombre.');
        const c = await guardar('casillas', { nombre });
        cerrar();
        if (alGuardar) alGuardar(c);
      };
    },
  });
}

