// =========================================================
// Agenda · calendario del mes con:
// - Ingresos fijos (se suman solos cuando llega la fecha)
// - Pagos fijos (se avisan y se pagan con un toque)
// - Fechas límite de deudas y cobros
// =========================================================

import { datos, guardar, borrar } from '../db.js';
import { bs, leerMonto, montoParaCasilla, repartir, hoy, mesActual, nombreMes, sumarMeses, diasDelMes, fechaEnMes, fechaLarga, resumenPeriodo, NOMBRES_PARTE } from '../dinero.js';
import { cabecera, tituloVolver, menuInferior, icono, esc, abrirHoja, confirmar, aviso, marcarError, montoVisible, $ } from '../ui.js';
import { nav, ir } from '../nav.js';
import { estadoCuotas } from '../cuotas.js';
import { estadoEn, aplicaEn, sumarIngresosAutomaticos } from '../programados.js';
import { hojaCasilla } from './ingreso.js';
import { hojaTipo } from './gasto.js';
import { filaMovimiento, abrirMovimiento } from './inicio.js';

let mes = null;
let diaSel = null;

export function pintar(raiz) {
  if (!mes) mes = mesActual();
  if (!diaSel || !diaSel.startsWith(mes)) diaSel = mes === mesActual() ? hoy() : `${mes}-01`;

  const eventos = eventosDelMes(mes);
  const r = resumenPeriodo(`${mes}-01`, `${mes}-${diasDelMes(mes)}`);
  let ingresos = r.ingresos;
  let gastos = r.gastos;
  for (const e of eventos) {
    if (e.tipo === 'ingresoFijo' && e.estado === 'pendiente') ingresos += e.prog.monto;
    if (e.tipo === 'pagoFijo' && e.estado === 'pendiente') gastos += e.prog.monto;
  }

  raiz.innerHTML = `
  <div class="pantalla">
    ${cabecera()}
    ${tituloVolver('Agenda')}

    <div class="glass tabs">
      <button class="b3d bs activo" style="color:var(--verde-osc)">${icono('agenda')}Calendario</button>
      <button id="programar" style="font-weight:600">${icono('mas', { grosor: 2.4 })}Programar</button>
    </div>

    <div class="glass selector-mes">
      <button class="b3d bs" id="mes-ant" aria-label="Mes anterior">${icono('izquierda', { grosor: 2.2 })}</button>
      <div class="t">${nombreMes(`${mes}-01`)}</div>
      <button class="b3d bs" id="mes-sig" aria-label="Mes siguiente">${icono('derecha', { grosor: 2.2 })}</button>
    </div>

    <div class="tres">
      <div class="glass stat"><div class="n">Ingresos</div><div class="m" style="color:var(--verde-osc)">${montoVisible(bs(ingresos))}</div></div>
      <div class="glass stat"><div class="n">Gastos</div><div class="m" style="color:var(--rojo)">${montoVisible(bs(gastos))}</div></div>
      <div class="glass stat"><div class="n">Queda</div><div class="m">${montoVisible(bs(ingresos - gastos))}</div></div>
    </div>
    <div class="sub" style="margin-top:-6px;padding:0 4px">Incluye lo ya registrado y lo programado que falta este mes.</div>

    <div class="glass tarjeta" style="padding:12px;gap:6px">
      <div class="cal-sem"><span>L</span><span>M</span><span>M</span><span>J</span><span>V</span><span>S</span><span>D</span></div>
      <div class="cal" role="grid" aria-label="${nombreMes(`${mes}-01`)}">${diasHTML(eventos)}</div>
      <div class="leyenda">
        <span><i class="c-ingreso"></i>Ingreso fijo</span>
        <span><i class="c-gasto"></i>Pago fijo</span>
        <span><i class="c-deuda"></i>Deuda</span>
        <span><i class="c-cobro"></i>Cobro</span>
      </div>
    </div>

    ${detalleDia(eventos)}

    ${listaProgramados()}
  </div>
  ${menuInferior('agenda')}`;

  conectar(raiz);
}

// Todo lo que pasa en el mes (programados y deudas)
function eventosDelMes(m) {
  const ev = [];
  for (const p of datos.programados) {
    if (!aplicaEn(p, m)) continue;
    const estado = estadoEn(p, m);
    ev.push({ tipo: p.clase === 'ingreso' ? 'ingresoFijo' : 'pagoFijo', fecha: fechaEnMes(m, p.dia), prog: p, estado, mes: m });
  }
  // Cada cuota sin pagar de las deudas (o la fecha límite si es un solo pago)
  for (const d of datos.deudas) {
    for (const c of estadoCuotas(d)) {
      if (!c.fecha.startsWith(m) || c.estado === 'pagada') continue;
      ev.push({ tipo: d.lado === 'debo' ? 'deuda' : 'cobro', fecha: c.fecha, deuda: d, cuota: c, pendiente: c.falta });
    }
  }
  return ev;
}

const CLASE_PUNTO = { ingresoFijo: 'c-ingreso', pagoFijo: 'c-gasto', deuda: 'c-deuda', cobro: 'c-cobro' };

function diasHTML(eventos) {
  const [a, mm] = mes.split('-').map(Number);
  const primerDia = (new Date(a, mm - 1, 1).getDay() + 6) % 7; // lunes = 0
  let html = '<span aria-hidden="true"></span>'.repeat(primerDia);
  for (let d = 1; d <= diasDelMes(mes); d++) {
    const fecha = `${mes}-${String(d).padStart(2, '0')}`;
    const delDia = eventos.filter((e) => e.fecha === fecha);
    const puntos = [...new Set(delDia.map((e) => CLASE_PUNTO[e.tipo]))].slice(0, 3);
    html += `<button data-dia="${fecha}" class="${fecha === hoy() ? 'hoy' : ''}" aria-pressed="${fecha === diaSel}"
      aria-label="${d}${fecha === hoy() ? ', hoy' : ''}: ${delDia.length ? delDia.length + ' programado' + (delDia.length > 1 ? 's' : '') : 'nada programado'}">
      <span>${d}</span><span class="puntos">${puntos.map((c) => `<i class="${c}"></i>`).join('')}</span></button>`;
  }
  return html;
}

function nombreCuenta(id) {
  return datos.cuentas.find((c) => c.id === id)?.nombre || 'Cuenta borrada';
}

function detalleDia(eventos) {
  const delDia = eventos.filter((e) => e.fecha === diaSel);
  const movs = datos.movimientos.filter((m) => m.fecha === diaSel && !(m.programadoId && delDia.some((e) => e.prog && e.prog.id === m.programadoId)));
  const items = delDia.map((e) => {
    if (e.tipo === 'ingresoFijo') {
      const estado = { hecho: 'Sumado ✓', omitido: 'No llegó', pendiente: e.fecha <= hoy() ? 'Se sumará al abrir' : 'Se sumará solo' }[e.estado];
      const cuentas = [...new Set(Object.values(e.prog.cuentas || {}).map(nombreCuenta))].join(', ');
      return `
      <button class="item-dia" data-prog="${e.prog.id}">
        <i class="c-ingreso"></i>
        <div class="txt"><div class="t1">${esc(e.prog.nombre)}</div><div class="t2">Ingreso fijo · Cada mes, día ${e.prog.dia} · ${esc(cuentas)}</div></div>
        <div class="m mas">+ ${bs(e.prog.monto)}<span class="estado">${estado}</span></div>
      </button>`;
    }
    if (e.tipo === 'pagoFijo') {
      return `
      <div class="item-dia">
        <i class="c-gasto"></i>
        <button class="txt" data-prog="${e.prog.id}" style="text-align:left"><div class="t1">${esc(e.prog.nombre)}</div><div class="t2">Pago fijo · Cada mes, día ${e.prog.dia} · ${esc(nombreCuenta(e.prog.cuentaId))}</div></button>
        <div class="m menos">− ${bs(e.prog.monto)}
          ${e.estado === 'pendiente'
            ? `<button class="b3d bp" data-pagar="${e.prog.id}" style="min-height:32px;font-size:calc(12px * var(--e-bot));padding:0 10px;margin-top:4px;border-radius:10px">Pagar</button>`
            : `<span class="estado">${e.estado === 'hecho' ? 'Pagado ✓' : 'No se pagó este mes'}</span>`}
        </div>
      </div>`;
    }
    return `
    <button class="item-dia" data-ir="#/deudas">
      <i class="${CLASE_PUNTO[e.tipo]}"></i>
      <div class="txt"><div class="t1">${esc(e.deuda.persona)}</div><div class="t2">${e.cuota.total > 1 ? `Cuota ${e.cuota.numero} de ${e.cuota.total} · ` : ''}${e.tipo === 'deuda' ? 'Pago de tu deuda' : 'Quedó en pagarte'}${e.cuota.estado === 'atrasada' ? ' · atrasada' : e.cuota.estado === 'porConfirmar' ? ' · ¿se pagó?' : ''}${e.deuda.concepto ? ' · ' + esc(e.deuda.concepto) : ''}</div></div>
      <div class="m ${e.tipo === 'deuda' ? 'menos' : 'neutro'}">${bs(e.pendiente)}</div>
    </button>`;
  });
  return `
  <div class="glass tarjeta" style="gap:4px;padding:12px 14px">
    <div style="font-size:calc(14px * var(--e-tit));font-weight:700;padding-bottom:4px">${fechaLarga(diaSel)}${diaSel === hoy() ? ' · hoy' : ''}</div>
    ${items.join('')}
    ${movs.length ? `<div class="sub" style="padding:6px 0 2px;font-weight:700">Registrado este día</div>
      <div class="lista" style="margin:0 -14px">${movs.map(filaMovimiento).join('')}</div>` : ''}
    ${!items.length && !movs.length ? '<div class="sub" style="padding:6px 0">Nada programado este día.</div>' : ''}
  </div>`;
}

function listaProgramados() {
  if (!datos.programados.length) {
    return `
    <div class="glass tarjeta">
      <div class="h-peq">Programa lo que se repite cada mes</div>
      <div class="texto">Con <b>Programar</b> puedes agendar tu <b>sueldo</b> (se suma solo cuando llega la fecha)
        y tus <b>pagos fijos</b> como alquiler, internet o luz (la app te avisa antes).</div>
    </div>`;
  }
  return `
  <div class="h" style="margin-top:4px">Programado cada mes</div>
  <div class="glass lista">
    ${datos.programados.map((p) => `
      <button class="mov" data-prog="${p.id}">
        <div class="ico ${p.clase === 'ingreso' ? 'verde' : 'naranja'}">${icono(p.clase === 'ingreso' ? 'ingreso' : 'agenda', { color: '#fff' })}</div>
        <div class="txt"><div class="t1">${esc(p.nombre)}</div><div class="t2">${p.clase === 'ingreso' ? 'Ingreso fijo · se suma solo' : 'Pago fijo'} · día ${p.dia}</div></div>
        <div class="m ${p.clase === 'ingreso' ? 'mas' : 'menos'}">${p.clase === 'ingreso' ? bs(p.monto, { signo: true }) : bs(-p.monto)}</div>
      </button>`).join('')}
  </div>`;
}

function conectar(raiz) {
  $(raiz, '#mes-ant').onclick = () => { mes = sumarMeses(mes, -1); nav.refrescar(); };
  $(raiz, '#mes-sig').onclick = () => { mes = sumarMeses(mes, 1); nav.refrescar(); };
  raiz.querySelectorAll('[data-dia]').forEach((b) => { b.onclick = () => { diaSel = b.dataset.dia; nav.refrescar(); }; });
  raiz.querySelectorAll('[data-prog]').forEach((b) => {
    b.onclick = () => hojaProgramado({ prog: datos.programados.find((p) => p.id === b.dataset.prog) });
  });
  raiz.querySelectorAll('[data-pagar]').forEach((b) => { b.onclick = () => ir(`#/gasto?programado=${b.dataset.pagar}&mes=${mes}`); });
  raiz.querySelectorAll('[data-ir]').forEach((b) => { b.onclick = () => ir(b.dataset.ir); });
  raiz.querySelectorAll('.lista [data-mov]').forEach((b) => {
    b.onclick = () => abrirMovimiento(datos.movimientos.find((x) => x.id === b.dataset.mov));
  });
  $(raiz, '#programar').onclick = elegirQueProgramar;
}

function elegirQueProgramar() {
  abrirHoja({
    titulo: '¿Qué quieres programar?',
    contenido: `
      <div class="glass lista">
        <button class="mov" id="p-ingreso">
          <div class="ico verde">${icono('ingreso', { color: '#fff' })}</div>
          <div class="txt"><div class="t1">Ingreso fijo</div><div class="t2" style="white-space:normal">Ej.: tu sueldo. Se suma solo cada mes cuando llega la fecha.</div></div>
        </button>
        <button class="mov" id="p-gasto">
          <div class="ico naranja">${icono('agenda', { color: '#fff' })}</div>
          <div class="txt"><div class="t1">Pago fijo</div><div class="t2" style="white-space:normal">Ej.: alquiler, internet, luz. La app te avisa antes de la fecha.</div></div>
        </button>
      </div>`,
    alAbrir(hoja, cerrar) {
      $(hoja, '#p-ingreso').onclick = () => { cerrar(); hojaProgramado({ clase: 'ingreso' }); };
      $(hoja, '#p-gasto').onclick = () => { cerrar(); hojaProgramado({ clase: 'gasto' }); };
    },
  });
}

// ---------- Crear o editar un ingreso fijo / pago fijo ----------
function hojaProgramado({ clase, prog }) {
  const editando = !!prog;
  clase = prog ? prog.clase : clase;
  const esIngreso = clase === 'ingreso';
  if (!datos.cuentas.length) { aviso('Primero crea tus cuentas en Mis cuentas.', { error: true, segundos: 3.5 }); return; }

  const primera = datos.cuentas[0].id;
  const ultimas = datos.ajustes.ultimasCuentasReparto || {};
  const valida = (id) => (datos.cuentas.some((c) => c.id === id) ? id : primera);
  const st = {
    casillaId: prog?.casillaId || datos.casillas[0]?.id || null,
    tipoId: prog?.tipoId || null,
    cuentas: {
      ahorro: valida(prog?.cuentas?.ahorro || ultimas.ahorro),
      necesidades: valida(prog?.cuentas?.necesidades || ultimas.necesidades),
      gustos: valida(prog?.cuentas?.gustos || ultimas.gustos),
    },
  };
  const diaHoy = Number(hoy().slice(8));
  const opcionesCuenta = (sel) => datos.cuentas.map((c) => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.nombre)}</option>`).join('');

  abrirHoja({
    titulo: editando ? `Editar ${esIngreso ? 'ingreso fijo' : 'pago fijo'}` : esIngreso ? 'Nuevo ingreso fijo' : 'Nuevo pago fijo',
    contenido: `
      <form id="f-prog" novalidate style="display:flex;flex-direction:column;gap:12px">
        <div class="ayuda">${esIngreso
          ? 'Cada mes, cuando llegue el día, la app sumará este ingreso <b>sola</b> con su reparto. Si no llega o llega distinto, lo puedes editar o quitar desde la campanita.'
          : 'La app te avisará unos días antes. Al tocar <b>Pagar</b>, se registra como gasto.'}</div>
        ${esIngreso ? `
        <div class="lbl">Casilla de ingreso
          <div class="chips" id="chips-casilla"></div>
        </div>` : `
        <label class="lbl">Nombre del pago
          <input class="inp" name="nombre" maxlength="40" value="${esc(prog?.nombre || '')}" placeholder="Ej.: Internet, Alquiler, Luz">
        </label>`}
        <div class="dos">
          <label class="lbl">Monto (Bs)<input class="inp" name="monto" inputmode="decimal" value="${editando ? montoParaCasilla(prog.monto) : ''}" placeholder="0"></label>
          <label class="lbl">Día del mes<input class="inp" name="dia" inputmode="numeric" maxlength="2" value="${prog?.dia || ''}" placeholder="1 a 31"></label>
        </div>
        ${esIngreso ? `
        <label class="lbl">De parte de (opcional)<input class="inp" name="dePartede" maxlength="40" value="${esc(prog?.dePartede || '')}" placeholder="Ej.: Empresa"></label>
        <div class="glass tarjeta" style="gap:0">
          <div class="h-peq" style="padding-bottom:6px">Reparto y depósito</div>
          ${['ahorro', 'necesidades', 'gustos'].map((g) => `
          <div class="parte">
            <div class="txt"><div class="t1">${NOMBRES_PARTE[g]} ${datos.ajustes.reparto[g]}%</div><div class="t2" data-parte="${g}">Bs 0</div></div>
            <select class="inp" name="cuenta-${g}">${opcionesCuenta(st.cuentas[g])}</select>
          </div>`).join('')}
        </div>` : `
        <div class="lbl">Tipo de gasto
          <div class="chips" id="chips-tipo"></div>
        </div>
        <label class="lbl">Pagar desde<select class="inp" name="cuenta">${opcionesCuenta(prog?.cuentaId || datos.ajustes.ultimaCuentaGasto || primera)}</select></label>`}
        ${editando ? '' : `
        <label class="lbl">¿Desde cuándo?
          <select class="inp" name="desde">
            <option value="${mesActual()}">Desde este mes</option>
            <option value="${sumarMeses(mesActual(), 1)}">Desde el próximo mes</option>
          </select>
          <span class="ayuda" id="ayuda-desde"></span>
        </label>`}
        <div class="botones ${editando ? '' : 'uno'}">
          ${editando ? `<button type="button" class="b3d bpeligro" id="eliminar">${icono('basura')}Quitar</button>` : ''}
          <button type="submit" class="b3d bp">${icono('ok', { grosor: 2.4 })}Guardar</button>
        </div>
      </form>`,
    alAbrir(hoja, cerrar) {
      const form = $(hoja, '#f-prog');

      const pintarCasillas = () => {
        const c = $(hoja, '#chips-casilla');
        if (!c) return;
        c.innerHTML = datos.casillas.map((x) => `<button type="button" class="b3d chip ${x.id === st.casillaId ? 'sel' : 'bs'}" data-c="${x.id}">${esc(x.nombre)}</button>`).join('')
          + '<button type="button" class="b3d chip add" id="nueva-casilla">+ Agregar casilla</button>';
        c.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { st.casillaId = b.dataset.c; pintarCasillas(); }; });
        $(c, '#nueva-casilla').onclick = () => hojaCasilla((x) => { st.casillaId = x.id; pintarCasillas(); });
      };
      const pintarTipos = () => {
        const c = $(hoja, '#chips-tipo');
        if (!c) return;
        c.innerHTML = datos.tipos.filter((t) => !t.oculto).map((t) => `<button type="button" class="b3d chip ${t.id === st.tipoId ? 'sel' : 'bs'}" data-t="${t.id}"><span class="punto ${t.grupo}"></span>${esc(t.nombre)}</button>`).join('')
          + '<button type="button" class="b3d chip add" id="nuevo-tipo">+ Agregar tipo</button>';
        c.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => { st.tipoId = b.dataset.t; pintarTipos(); }; });
        $(c, '#nuevo-tipo').onclick = () => hojaTipo((t) => { st.tipoId = t.id; pintarTipos(); });
      };
      pintarCasillas();
      pintarTipos();

      const actualizar = () => {
        const monto = leerMonto(form.monto.value) || 0;
        if (esIngreso) {
          const partes = repartir(monto);
          hoja.querySelectorAll('[data-parte]').forEach((el) => { el.textContent = bs(partes[el.dataset.parte]); });
        }
        const ayuda = $(hoja, '#ayuda-desde');
        const dia = Number(form.dia.value);
        if (ayuda && form.desde.value === mesActual() && dia >= 1 && dia <= diaHoy && esIngreso) {
          ayuda.textContent = `El día ${dia} de este mes ya pasó: se sumará apenas guardes. Si ya lo registraste a mano, elige "Desde el próximo mes".`;
        } else if (ayuda) ayuda.textContent = '';
      };
      form.addEventListener('input', actualizar);
      if (form.desde) {
        // Si el día ya pasó este mes, sugerimos empezar el próximo
        form.dia.addEventListener('change', () => {
          const dia = Number(form.dia.value);
          if (esIngreso && dia >= 1 && dia <= diaHoy) form.desde.value = sumarMeses(mesActual(), 1);
          actualizar();
        });
      }
      actualizar();

      form.onsubmit = async (e) => {
        e.preventDefault();
        const monto = leerMonto(form.monto.value);
        if (!monto) return marcarError(form.monto, 'Escribe el monto.');
        const dia = Number(form.dia.value);
        if (!Number.isInteger(dia) || dia < 1 || dia > 31) return marcarError(form.dia, 'El día va de 1 a 31.');
        let datosProg;
        if (esIngreso) {
          const casilla = datos.casillas.find((c) => c.id === st.casillaId);
          if (!casilla) return marcarError(null, 'Elige o crea una casilla (ej.: Sueldo).');
          datosProg = {
            nombre: casilla.nombre, casillaId: casilla.id, subtipo: 'ordinario',
            dePartede: form.dePartede.value.trim(),
            cuentas: { ahorro: form['cuenta-ahorro'].value, necesidades: form['cuenta-necesidades'].value, gustos: form['cuenta-gustos'].value },
          };
        } else {
          const nombre = form.nombre.value.trim();
          if (!nombre) return marcarError(form.nombre, 'Escribe el nombre del pago (ej.: Internet).');
          const tipo = datos.tipos.find((t) => t.id === st.tipoId);
          if (!tipo) return marcarError(null, 'Elige el tipo de gasto (o crea uno).');
          datosProg = { nombre, tipoId: tipo.id, grupo: tipo.grupo, cuentaId: form.cuenta.value };
        }
        await guardar('programados', {
          ...(prog || {}),
          clase, monto, dia, ...datosProg,
          desde: prog ? prog.desde : form.desde.value,
          omitidos: prog?.omitidos || {},
        });
        cerrar();
        const creados = esIngreso ? await sumarIngresosAutomaticos() : 0;
        aviso(creados ? `Guardado ✓ y se sumó ${creados === 1 ? 'el ingreso' : creados + ' ingresos'} de este mes` : 'Guardado ✓', { segundos: 3.5 });
        nav.refrescar();
      };

      const eliminar = $(hoja, '#eliminar');
      if (eliminar) eliminar.onclick = async () => {
        cerrar();
        const ok = await confirmar(`¿Dejar de programar <b>${esc(prog.nombre)}</b>? Lo que ya se registró se mantiene.`, { si: 'Quitar', peligro: true });
        if (!ok) return;
        await borrar('programados', prog.id);
        aviso('Quitado de la agenda');
        nav.refrescar();
      };
    },
  });
}

