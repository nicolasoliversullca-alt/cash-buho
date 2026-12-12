// =========================================================
// Nuevo ingreso · con el reparto 20 / 50 / 30
//
// Al guardar un ingreso ordinario, la app lo reparte:
// primero el AHORRO (20%), luego NECESIDADES (50%) y GUSTOS (30%).
// Cada parte se deposita en la cuenta que la persona elige.
// Los porcentajes se cambian en Ajustes.
// =========================================================

import { datos, guardar, guardarAjuste, borrar } from '../db.js';
import { bs, leerMonto, montoParaCasilla, repartir, hoy, mesActual, sumarMeses, NOMBRES_PARTE } from '../dinero.js';
import { cabecera, tituloVolver, menuInferior, icono, esc, abrirHoja, confirmar, aviso, marcarError, $ } from '../ui.js';
import { ir } from '../nav.js';
import { hojaCuenta } from './cuentas.js';
import { omitirMes } from '../programados.js';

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
      modo: 'repartir',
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
    repetir: null, // null = la app decide (sí, si esa casilla aún no se suma sola)
    casillaId: datos.casillas[0]?.id || null,
    nombreExtra: '',
    monto: '',
    fecha: hoy(),
    dePartede: '',
    descripcion: '',
    modo: 'repartir',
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

    ${esOrd && !original ? repetirHTML() : ''}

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

// ¿Ya hay un ingreso fijo de la Agenda para esta casilla?
function progDeCasilla(casillaId) {
  return datos.programados.find((p) => p.clase === 'ingreso' && p.casillaId === casillaId);
}

function repetirActivo() {
  if (st.repetir !== null) return st.repetir;
  return !!st.casillaId && !progDeCasilla(st.casillaId);
}

// Opción: que este ingreso se sume solo cada mes (crea un ingreso fijo en la Agenda)
function repetirHTML() {
  const prog = st.casillaId && progDeCasilla(st.casillaId);
  if (prog) {
    return `
    <div class="glass alerta">
      <div class="ico verde" style="width:32px;height:32px">${icono('agenda', { color: '#fff' })}</div>
      <span class="cuerpo"><b>${esc(prog.nombre)}</b> ya se suma solo cada mes (día ${prog.dia}). Lo puedes cambiar en la <a href="#/agenda" style="color:var(--verde-osc);font-weight:700">Agenda</a>.</span>
    </div>`;
  }
  const dia = st.fecha ? Number(st.fecha.slice(8, 10)) : '';
  return `
  <div class="glass tarjeta" style="gap:6px">
    <label class="fila-ajuste" style="cursor:pointer">
      <div class="txt"><div class="h-peq">Sumarlo solo cada mes</div>
        <div class="sub" id="texto-repetir">Cada día ${dia}, con el mismo monto y las mismas cuentas</div></div>
      <span class="interruptor"><input type="checkbox" id="repetir" ${repetirActivo() ? 'checked' : ''}><span></span></span>
    </label>
    <div class="ayuda">Si el pago no llega o llega distinto, la campanita te preguntará y lo podrás editar.</div>
  </div>`;
}

function repartoHTML(esOrd, r) {
  // Ordinarios y extraordinarios se reparten igual (decisión del cliente)
  const partes = [['ahorro', r.ahorro], ['necesidades', r.necesidades], ['gustos', r.gustos]];
  return `
  <div class="glass tarjeta">
    <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">
      <div class="h-peq">Reparto y depósito</div>
    </div>
    <div class="texto">Primero se aparta el ahorro. Elige en qué cuenta se deposita cada parte.</div>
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

  const repetir = $(raiz, '#repetir');
  if (repetir) repetir.onchange = () => { st.repetir = repetir.checked; };
  const campoFecha = $(raiz, '[data-campo=fecha]');
  const textoRepetir = $(raiz, '#texto-repetir');
  if (campoFecha && textoRepetir) campoFecha.addEventListener('input', () => {
    if (campoFecha.value) textoRepetir.textContent = `Cada día ${Number(campoFecha.value.slice(8, 10))}, con el mismo monto y las mismas cuentas`;
  });

  $(raiz, '#guardar').onclick = () => guardarIngreso(raiz, original);

  const eliminar = $(raiz, '#eliminar');
  if (eliminar) eliminar.onclick = async () => {
    if (await confirmar('¿Eliminar este ingreso? Los saldos de las cuentas y el ahorro apartado vuelven a como estaban antes.', { si: 'Eliminar', peligro: true })) {
      // Si lo había sumado la Agenda, que no lo vuelva a sumar este mes
      if (original.programadoId) await omitirMes(original.programadoId, original.mesProgramado);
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

  const montos = calcularPartes();
  const partes = Object.entries(montos)
    .filter(([, m]) => m > 0)
    .map(([grupo, m]) => ({ grupo, monto: m, cuentaId: st.cuentas[grupo] }));

  // ¿Se suma solo cada mes? Se crea el ingreso fijo en la Agenda y este ingreso queda como el de este mes
  let enlace = {};
  let creoProgramado = false;
  const mesDelIngreso = st.fecha.slice(0, 7);
  if (!original && esOrd && !progDeCasilla(st.casillaId) && repetirActivo()) {
    const prog = await guardar('programados', {
      clase: 'ingreso', nombre, casillaId: st.casillaId, subtipo: 'ordinario',
      monto, dia: Number(st.fecha.slice(8, 10)), dePartede: st.dePartede.trim(),
      // Si el ingreso es de un mes pasado, el automático empieza el próximo mes (para no duplicar)
      cuentas: { ...st.cuentas }, desde: mesDelIngreso >= mesActual() ? mesDelIngreso : sumarMeses(mesActual(), 1), omitidos: {},
    });
    if (mesDelIngreso >= mesActual()) enlace = { programadoId: prog.id, mesProgramado: mesDelIngreso };
    creoProgramado = true;
  }

  const mov = await guardar('movimientos', {
    ...enlace,
    ...(original || {}),
    clase: 'ingreso',
    subtipo: st.subtipo,
    casillaId: esOrd ? st.casillaId : null,
    nombre,
    monto,
    fecha: st.fecha,
    dePartede: st.dePartede.trim(),
    descripcion: st.descripcion.trim(),
    modo: 'repartir',
    confirmado: original && original.automatico ? true : original?.confirmado,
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
  if (creoProgramado) aviso(`Listo ✓ ${nombre} se sumará solo cada día ${mov.fecha.slice(8, 10).replace(/^0/, '')}`, { segundos: 3.5 });
  if (datos.ajustes.ofrecerDiezmo) ofrecerDiezmo(mov);
  else { if (!creoProgramado) aviso('Ingreso guardado ✓'); ir('#/inicio'); }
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

