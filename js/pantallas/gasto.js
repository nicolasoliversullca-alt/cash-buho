// =========================================================
// Nuevo gasto · tipo, grupo (Necesidad / Gusto / Ahorro) y cuenta
//
// - "Diezmo y ofrendas" viene creado, primero en la lista,
//   en el grupo Necesidades.
// - Un gasto del grupo "Ahorro" se paga con el ahorro apartado:
//   baja el ahorro, no lo disponible para gastar.
// =========================================================

import { datos, guardar, guardarAjuste, borrar } from '../db.js';
import { bs, leerMonto, montoParaCasilla, saldoCuenta, ahorroApartado, hoy, NOMBRES_GRUPO, NOMBRES_TIPO_CUENTA } from '../dinero.js';
import { cabecera, tituloVolver, menuInferior, icono, esc, abrirHoja, confirmar, aviso, marcarError, $ } from '../ui.js';
import { ir } from '../nav.js';
import { hojaCuenta } from './cuentas.js';

let st = null;

export function pintar(raiz, params) {
  const original = params.id ? datos.movimientos.find((m) => m.id === params.id && m.clase === 'gasto') : null;
  const clave = params.id || (params.diezmo ? 'diezmo-' + params.diezmo : params.programado ? `prog-${params.programado}-${params.mes}` : 'nuevo');
  if (!st || st.idPantalla !== clave) st = estadoInicial(original, params, clave);
  dibujar(raiz, original);
}

export function salir() { st = null; }

function estadoInicial(m, params, clave) {
  if (m) {
    return {
      idPantalla: clave,
      monto: montoParaCasilla(m.monto),
      tipoId: m.tipoId,
      grupo: m.grupo,
      cuentaId: m.cuentaId,
      fecha: m.fecha,
      nota: m.nota || '',
      ingresoId: m.ingresoId || null,
    };
  }
  // Pago de un pago fijo de la Agenda: los datos vienen llenos
  const prog = params.programado ? datos.programados.find((p) => p.id === params.programado) : null;
  if (prog) {
    const tipo = datos.tipos.find((t) => t.id === prog.tipoId);
    return {
      idPantalla: clave,
      monto: montoParaCasilla(prog.monto),
      tipoId: tipo ? tipo.id : null,
      grupo: tipo ? prog.grupo || tipo.grupo : null,
      cuentaId: datos.cuentas.some((c) => c.id === prog.cuentaId) ? prog.cuentaId : datos.cuentas[0]?.id || null,
      fecha: hoy(),
      nota: prog.nombre,
      ingresoId: null,
      programadoId: prog.id,
      mesProgramado: params.mes,
    };
  }
  const diezmo = !!params.diezmo;
  const ingreso = diezmo ? datos.movimientos.find((x) => x.id === params.diezmo) : null;
  // Para el diezmo, proponemos la cuenta donde entró la mayor parte del ingreso
  let cuentaId = datos.ajustes.ultimaCuentaGasto;
  if (ingreso) {
    const mayor = [...ingreso.partes].sort((a, b) => b.monto - a.monto)[0];
    if (mayor) cuentaId = mayor.cuentaId;
  }
  if (!datos.cuentas.some((c) => c.id === cuentaId)) cuentaId = datos.cuentas[0]?.id || null;
  return {
    idPantalla: clave,
    monto: '',
    tipoId: diezmo ? 'diezmo' : null,
    grupo: diezmo ? 'necesidad' : null,
    cuentaId,
    fecha: ingreso ? ingreso.fecha : hoy(),
    nota: ingreso ? `De: ${ingreso.nombre}` : '',
    ingresoId: ingreso ? ingreso.id : null,
  };
}

function dibujar(raiz, original) {
  const ingreso = st.ingresoId ? datos.movimientos.find((x) => x.id === st.ingresoId) : null;
  const tipo = datos.tipos.find((t) => t.id === st.tipoId);
  const esDiezmo = st.tipoId === 'diezmo';
  const diezPorCiento = ingreso ? Math.round(ingreso.monto / 10) : 0;

  raiz.innerHTML = `
  <div class="pantalla">
    ${cabecera()}
    ${tituloVolver(original ? 'Editar gasto' : 'Nuevo movimiento')}

    ${original ? '' : `
    <div class="glass tabs">
      <button class="b3d bs activo" style="color:var(--rojo)">${icono('gasto', { grosor: 2.2 })}Gasto</button>
      <a href="#/ingreso">${icono('ingreso', { grosor: 2.2 })}Ingreso</a>
    </div>`}

    ${st.programadoId && !original ? `
    <div class="glass tarjeta" style="flex-direction:row;align-items:center;gap:12px">
      <div class="ico naranja" style="width:38px;height:38px">${icono('agenda', { color: '#fff' })}</div>
      <div style="flex-grow:1;min-width:0;font-size:calc(13px * var(--e-txt));line-height:1.4">Pago fijo de la Agenda: <b>${esc(st.nota)}</b>.
        Revisa el monto y la cuenta, y guarda.</div>
    </div>` : ''}

    ${ingreso && esDiezmo && !original ? `
    <div class="glass tarjeta" style="flex-direction:row;align-items:center;gap:12px">
      <div class="ico verde" style="width:38px;height:38px">${icono('corazon', { color: '#fff' })}</div>
      <div style="flex-grow:1;min-width:0;font-size:calc(13px * var(--e-txt));line-height:1.4">
        <b>Diezmo y ofrendas</b> del ingreso <b>${esc(ingreso.nombre)}</b> (${bs(ingreso.monto)}).
        Como referencia, el 10% es <b>${bs(diezPorCiento)}</b>.
      </div>
      <button class="b3d bs chip" id="usar-diez" style="flex-shrink:0;font-weight:700">Usar</button>
    </div>` : ''}

    <div class="glass tarjeta">
      <label class="lbl">Monto (Bs)
        <input class="inp monto" data-campo="monto" inputmode="decimal" value="${esc(st.monto)}" placeholder="0">
      </label>
    </div>

    <div class="glass tarjeta">
      <div class="h-peq">Tipo de gasto</div>
      <div class="chips">
        ${datos.tipos.filter((t) => !t.oculto || t.id === st.tipoId).map((t) => `
          <button class="b3d chip ${t.id === st.tipoId ? 'sel' : 'bs'}" data-tipo="${t.id}">
            <span class="punto ${t.grupo}"></span>${esc(t.nombre)}
          </button>`).join('')}
        <button class="b3d chip add" id="agregar-tipo">+ Agregar tipo</button>
      </div>
      ${datos.tipos.filter((t) => !t.oculto).length <= 1 ? `<div class="ayuda">Crea tus tipos de gasto con "+ Agregar tipo".
        Ej.: <b>Comida</b>, <b>Transporte</b>, <b>Servicios</b> (necesidades) o <b>Salidas</b> (gusto).</div>` : ''}
      <div style="display:flex;flex-wrap:wrap;gap:6px 14px;font-size:calc(12px * var(--e-txt));color:var(--texto-2)">
        <span><span class="punto necesidad" style="margin-right:5px"></span>Necesidad (${datos.ajustes.reparto.necesidades}%)</span>
        <span><span class="punto gusto" style="margin-right:5px"></span>Gusto (${datos.ajustes.reparto.gustos}%)</span>
        <span><span class="punto ahorro" style="margin-right:5px"></span>Ahorro (sale de lo ahorrado)</span>
      </div>
    </div>

    ${tipo ? `
    <div class="glass tarjeta">
      <div class="h-peq">Grupo de este gasto</div>
      <div class="chips">
        ${['necesidad', 'gusto', 'ahorro'].map((g) => `
          <button class="b3d chip ${g === st.grupo ? 'sel' : 'bs'}" data-grupo="${g}" ${(esDiezmo || st.tipoId === 'deudas') && g !== 'necesidad' ? 'disabled' : ''}>
            <span class="punto ${g}"></span>${NOMBRES_GRUPO[g]}
          </button>`).join('')}
      </div>
      <div class="ayuda">${esDiezmo
        ? 'El diezmo y las ofrendas se cuentan dentro de Necesidades.'
        : st.tipoId === 'deudas'
        ? 'Los pagos de deudas se cuentan dentro de Necesidades.'
        : st.grupo === 'ahorro'
          ? `Este gasto se paga con tu <b>ahorro apartado</b> (hoy: ${bs(ahorroApartado())}). La guía es usar hasta el 20% de lo ahorrado.`
          : `Normalmente "${esc(tipo.nombre)}" es ${NOMBRES_GRUPO[tipo.grupo].toLowerCase()}. Puedes cambiarlo solo para este gasto.`}</div>
    </div>` : ''}

    <div class="glass tarjeta">
      <div class="h-peq">Pagar desde</div>
      <div class="chips">
        ${datos.cuentas.map((c) => `
          <button class="b3d chip ${c.id === st.cuentaId ? 'sel' : 'bs'}" data-cuenta="${c.id}">
            ${esc(c.nombre)}${c.tipo !== 'efectivo' ? `<span class="peq">${NOMBRES_TIPO_CUENTA[c.tipo]}</span>` : ''}
          </button>`).join('')}
        <button class="b3d chip add" id="agregar-cuenta">+ Agregar cuenta</button>
      </div>
    </div>

    <div class="dos">
      <label class="lbl">Fecha<input class="inp" type="date" data-campo="fecha" value="${st.fecha}"></label>
      <label class="lbl">Nota<input class="inp" data-campo="nota" maxlength="60" value="${esc(st.nota)}" placeholder="Ej.: Supermercado"></label>
    </div>

    <div style="display:grid;grid-template-columns:${original ? '56px minmax(0,1fr)' : '1fr'};gap:10px;margin-top:6px">
      ${original ? `<button class="b3d bpeligro" id="eliminar" aria-label="Borrar gasto" style="padding:0">${icono('basura', { tam: 20 })}</button>` : ''}
      <button class="b3d bp" id="guardar" style="font-size:calc(16px * var(--e-bot))">${icono('ok', { grosor: 2.4, tam: 20 })}Guardar gasto</button>
    </div>
  </div>
  ${menuInferior('inicio')}`;

  conectar(raiz, original, diezPorCiento);
}

function conectar(raiz, original, diezPorCiento) {
  raiz.querySelectorAll('[data-campo]').forEach((el) => {
    el.addEventListener('input', () => { st[el.dataset.campo] = el.value; });
  });
  raiz.querySelectorAll('[data-tipo]').forEach((b) => {
    b.onclick = () => {
      const t = datos.tipos.find((x) => x.id === b.dataset.tipo);
      st.tipoId = t.id;
      st.grupo = t.grupo;
      dibujar(raiz, original);
    };
  });
  raiz.querySelectorAll('[data-grupo]').forEach((b) => {
    b.onclick = () => { st.grupo = b.dataset.grupo; dibujar(raiz, original); };
  });
  raiz.querySelectorAll('[data-cuenta]').forEach((b) => {
    b.onclick = () => { st.cuentaId = b.dataset.cuenta; dibujar(raiz, original); };
  });
  const usarDiez = $(raiz, '#usar-diez');
  if (usarDiez) usarDiez.onclick = () => {
    st.monto = montoParaCasilla(diezPorCiento);
    $(raiz, '[data-campo=monto]').value = st.monto;
  };
  $(raiz, '#agregar-tipo').onclick = () => hojaTipo((t) => { st.tipoId = t.id; st.grupo = t.grupo; dibujar(raiz, original); });
  $(raiz, '#agregar-cuenta').onclick = () => hojaCuenta({ tipo: 'efectivo', alGuardar: (c) => { if (c) st.cuentaId = c.id; dibujar(raiz, original); } });
  $(raiz, '#guardar').onclick = () => guardarGasto(raiz, original);

  const eliminar = $(raiz, '#eliminar');
  if (eliminar) eliminar.onclick = async () => {
    if (await confirmar('¿Eliminar este gasto? El dinero vuelve a la cuenta de donde salió.', { si: 'Eliminar', peligro: true })) {
      await borrar('movimientos', original.id);
      aviso('Gasto eliminado');
      salir();
      ir('#/inicio');
    }
  };
}

async function guardarGasto(raiz, original) {
  const monto = leerMonto(st.monto);
  if (!monto) return marcarError($(raiz, '[data-campo=monto]'), 'Escribe el monto. Ej.: 186 o 186,50');
  const tipo = datos.tipos.find((t) => t.id === st.tipoId);
  if (!tipo) return marcarError($(raiz, '#agregar-tipo'), 'Elige el tipo de gasto (o crea uno).');
  if (!st.cuentaId || !datos.cuentas.some((c) => c.id === st.cuentaId)) return marcarError($(raiz, '#agregar-cuenta'), 'Elige de qué cuenta sale el dinero.');
  if (!st.fecha) return marcarError($(raiz, '[data-campo=fecha]'), 'Elige la fecha.');

  // Avisos antes de guardar (no impiden guardar, solo preguntan)
  const anterior = original ? original.monto : 0;
  const cuenta = datos.cuentas.find((c) => c.id === st.cuentaId);
  const saldo = saldoCuenta(cuenta.id) + (original && original.cuentaId === cuenta.id ? anterior : 0);
  if (monto > saldo) {
    const ok = await confirmar(`<b>${esc(cuenta.nombre)}</b> tiene ${bs(saldo)}. Con este gasto quedará en negativo. ¿Guardar igual?`, { si: 'Guardar igual' });
    if (!ok) return;
  }
  if (st.grupo === 'ahorro') {
    const ahorro = ahorroApartado() + (original && original.grupo === 'ahorro' ? anterior : 0);
    if (monto > ahorro) {
      const ok = await confirmar(`Tu ahorro apartado es ${bs(ahorro)}. Este gasto es más grande y lo dejaría en negativo. ¿Guardar igual?`, { si: 'Guardar igual' });
      if (!ok) return;
    } else if (monto > ahorro * 0.2) {
      const pct = Math.round((monto / ahorro) * 100);
      const ok = await confirmar(`Este gasto usa el <b>${pct}%</b> de tu ahorro apartado. La guía es usar hasta el 20%. ¿Seguro que quieres sacarlo del ahorro?`, { si: 'Sí, usar el ahorro' });
      if (!ok) return;
    }
  }

  await guardar('movimientos', {
    ...(original || {}),
    clase: 'gasto',
    monto,
    tipoId: tipo.id,
    nombreTipo: tipo.nombre, // se guarda el nombre por si el tipo se borra después
    grupo: st.grupo || tipo.grupo,
    cuentaId: st.cuentaId,
    fecha: st.fecha,
    nota: st.nota.trim(),
    ingresoId: st.ingresoId || null,
    programadoId: st.programadoId || (original && original.programadoId) || null,
    mesProgramado: st.mesProgramado || (original && original.mesProgramado) || null,
  });
  await guardarAjuste('ultimaCuentaGasto', st.cuentaId);
  salir();
  aviso(original ? 'Gasto actualizado ✓' : 'Gasto guardado ✓');
  ir('#/inicio');
}

// ---------- Crear un tipo de gasto ----------
export function hojaTipo(alGuardar) {
  let grupo = 'necesidad';
  abrirHoja({
    titulo: 'Nuevo tipo de gasto',
    contenido: `
      <form id="f-tipo" novalidate style="display:flex;flex-direction:column;gap:12px">
        <label class="lbl">Nombre
          <input class="inp" name="nombre" maxlength="30" placeholder="Ej.: Comida, Transporte, Salidas">
        </label>
        <div class="lbl">¿En qué grupo va normalmente?
          <div class="chips">
            ${['necesidad', 'gusto', 'ahorro'].map((g) => `<button type="button" class="b3d chip ${g === grupo ? 'sel' : 'bs'}" data-g="${g}"><span class="punto ${g}"></span>${NOMBRES_GRUPO[g]}</button>`).join('')}
          </div>
          <span class="ayuda"><b>Necesidad:</b> lo que no puedes dejar de pagar (comida, pasajes, servicios).
            <b>Gusto:</b> lo que te gusta pero podrías evitar (salidas, antojos).
            <b>Ahorro:</b> gastos que se pagan con lo ahorrado (emergencias, una meta).</span>
        </div>
        <div class="botones uno"><button type="submit" class="b3d bp">${icono('ok', { grosor: 2.4 })}Crear tipo</button></div>
      </form>`,
    alAbrir(hoja, cerrar) {
      const form = $(hoja, '#f-tipo');
      hoja.querySelectorAll('[data-g]').forEach((b) => {
        b.onclick = () => {
          grupo = b.dataset.g;
          hoja.querySelectorAll('[data-g]').forEach((x) => { x.className = `b3d chip ${x.dataset.g === grupo ? 'sel' : 'bs'}`; });
        };
      });
      form.onsubmit = async (e) => {
        e.preventDefault();
        const nombre = form.nombre.value.trim();
        if (!nombre) return marcarError(form.nombre, 'Escribe el nombre del tipo de gasto.');
        if (datos.tipos.some((t) => t.nombre.toLowerCase() === nombre.toLowerCase())) return marcarError(form.nombre, 'Ya tienes un tipo con ese nombre.');
        const t = await guardar('tipos', { nombre, grupo, orden: 10 });
        cerrar();
        if (alGuardar) alGuardar(t);
      };
    },
  });
}
