// =========================================================
// Deudas · "Lo que debo" y "Me deben", en la misma pantalla
//
// Cómo cuenta el dinero (pensado para que los saldos cuadren):
// - Si te PRESTARON dinero y entró a una cuenta → sube esa cuenta
//   (no es un ingreso: es dinero que hay que devolver).
// - Cada PAGO de tu deuda es un gasto de "Necesidad" (tipo
//   "Pago de deudas"): así aparece en Resumen y Reportes.
// - Si TÚ prestaste dinero de una cuenta → baja esa cuenta
//   (no es un gasto: te lo van a devolver).
// - Cada COBRO que te devuelven → sube la cuenta (no es ingreso).
// - Las fechas límite aparecen en el calendario de la Agenda.
// =========================================================

import { datos, guardar, borrar } from '../db.js';
import { bs, leerMonto, montoParaCasilla, hoy, fechaCorta, cuandoVence, diasEntre, estadoDeuda, totalDeudas, saldoCuenta } from '../dinero.js';
import { cabecera, tituloVolver, menuInferior, icono, esc, abrirHoja, confirmar, aviso, marcarError, montoVisible, $ } from '../ui.js';
import { nav } from '../nav.js';

const TEXTOS = {
  debo: {
    seccion: 'Lo que debo', agregar: '+ Agregar deuda', nueva: 'Nueva deuda', persona: '¿A quién le debes?',
    ejPersona: 'Ej.: Juan, Banco Unión, Tienda', fechaLim: 'Fecha límite para pagar', pagar: 'Registrar pago',
    vacio: 'No tienes deudas pendientes. 🎉', cuentaPregunta: '¿Te prestaron este dinero y entró a una de tus cuentas?',
    cuentaAyuda: 'Si es así, el dinero se suma a esa cuenta (no cuenta como ingreso, porque hay que devolverlo).',
  },
  meDeben: {
    seccion: 'Me deben', agregar: '+ Agregar deudor', nueva: 'Nuevo deudor', persona: '¿Quién te debe?',
    ejPersona: 'Ej.: María, mi primo', fechaLim: '¿Cuándo quedó en pagarte?', pagar: 'Registrar cobro',
    vacio: 'Nadie te debe dinero.', cuentaPregunta: '¿Le prestaste dinero de una de tus cuentas?',
    cuentaAyuda: 'Si es así, el dinero sale de esa cuenta (no cuenta como gasto, porque te lo van a devolver).',
  },
};

let verSaldadas = { debo: false, meDeben: false };

export function pintar(raiz) {
  raiz.innerHTML = `
  <div class="pantalla">
    ${cabecera()}
    ${tituloVolver('Deudas', 'Lo que debes y lo que te deben')}

    <div class="dos" style="gap:8px">
      <div class="glass stat"><div class="n">Debo (pendiente)</div><div class="m" style="color:var(--rojo)">${montoVisible(bs(totalDeudas('debo')))}</div></div>
      <div class="glass stat"><div class="n">Me deben (pendiente)</div><div class="m" style="color:var(--azul)">${montoVisible(bs(totalDeudas('meDeben')))}</div></div>
    </div>

    ${seccion('debo')}
    ${seccion('meDeben')}

    <div class="sub" style="font-weight:600;padding:0 4px">Las fechas límite también aparecen en el calendario de la Agenda y en la campanita de Inicio.</div>
  </div>
  ${menuInferior('inicio')}`;

  raiz.querySelectorAll('[data-agregar]').forEach((b) => { b.onclick = () => hojaDeuda({ lado: b.dataset.agregar }); });
  raiz.querySelectorAll('[data-deuda]').forEach((b) => {
    b.onclick = () => hojaDetalle(datos.deudas.find((d) => d.id === b.dataset.deuda));
  });
  raiz.querySelectorAll('[data-saldadas]').forEach((b) => {
    b.onclick = () => { verSaldadas[b.dataset.saldadas] = !verSaldadas[b.dataset.saldadas]; nav.refrescar(); };
  });
}

function seccion(lado) {
  const t = TEXTOS[lado];
  const todas = datos.deudas.filter((d) => d.lado === lado);
  const pendientes = todas.filter((d) => !estadoDeuda(d).saldada);
  const saldadas = todas.filter((d) => estadoDeuda(d).saldada);
  return `
  <div class="glass tarjeta">
    <div class="cabeza-grupo">
      <div class="ico ${lado === 'debo' ? 'rojo' : 'azul'}">${icono('deudas', { color: '#fff' })}</div>
      <div class="n">${t.seccion}</div>
      <div class="m">${montoVisible(bs(totalDeudas(lado)))}</div>
    </div>
    ${pendientes.length ? `<div>${pendientes.map(filaDeuda).join('')}</div>` : `<div class="vacio" style="padding:8px">${t.vacio}</div>`}
    ${saldadas.length ? `
      <button class="sub" data-saldadas="${lado}" style="text-align:left;font-weight:700;padding:4px 2px">
        ${verSaldadas[lado] ? '▾' : '▸'} ${lado === 'debo' ? 'Pagadas' : 'Cobradas'} (${saldadas.length})
      </button>
      ${verSaldadas[lado] ? `<div>${saldadas.map(filaDeuda).join('')}</div>` : ''}` : ''}
    <button class="b3d add ancho" data-agregar="${lado}">${t.agregar}</button>
  </div>`;
}

function etiquetaFecha(d, e) {
  if (e.saldada) return `<span class="etiqueta verde">${d.lado === 'debo' ? 'Pagada' : 'Cobrada'} ✓</span>`;
  if (!d.fechaLimite) return '<span class="etiqueta">Sin fecha</span>';
  const dias = diasEntre(hoy(), d.fechaLimite);
  const clase = dias < 0 ? 'rojo' : dias <= 7 ? 'naranja' : '';
  return `<span class="etiqueta ${clase}">${cuandoVence(d.fechaLimite)} · ${fechaCorta(d.fechaLimite)}</span>`;
}

function filaDeuda(d) {
  const e = estadoDeuda(d);
  const pct = d.monto ? Math.round((e.pagado / d.monto) * 100) : 0;
  return `
  <button class="deuda" data-deuda="${d.id}">
    <div class="fila">
      <div style="min-width:0">
        <div class="t1">${esc(d.persona)}</div>
        ${d.concepto ? `<div class="t2">${esc(d.concepto)}</div>` : ''}
      </div>
      <div class="m" style="color:${d.lado === 'debo' ? 'var(--rojo)' : 'var(--azul)'}">${montoVisible(bs(e.pendiente))}</div>
    </div>
    ${e.pagado > 0 ? `<div class="bar"><div class="fill ${d.lado === 'debo' ? 'verde' : 'morado'}" style="width:${pct}%"></div></div>` : ''}
    <div class="fila">
      ${etiquetaFecha(d, e)}
      <span class="t2">${e.pagado > 0 ? `${d.lado === 'debo' ? 'Pagado' : 'Cobrado'} ${bs(e.pagado)} de ${bs(d.monto)}` : `Total ${bs(d.monto)}`}</span>
    </div>
  </button>`;
}

// ---------- Crear o editar una deuda ----------
export function hojaDeuda({ lado, deuda } = {}) {
  const editando = !!deuda;
  lado = deuda ? deuda.lado : lado;
  const t = TEXTOS[lado];
  const movInicial = editando && deuda.movInicialId ? datos.movimientos.find((m) => m.id === deuda.movInicialId) : null;

  abrirHoja({
    titulo: editando ? 'Editar' : t.nueva,
    contenido: `
      <form id="f-deuda" novalidate style="display:flex;flex-direction:column;gap:12px">
        <label class="lbl">${t.persona}
          <input class="inp" name="persona" maxlength="40" value="${esc(deuda?.persona || '')}" placeholder="${t.ejPersona}">
        </label>
        <label class="lbl">¿Por qué? (opcional)
          <input class="inp" name="concepto" maxlength="60" value="${esc(deuda?.concepto || '')}" placeholder="Ej.: Préstamo, Compra del celular">
        </label>
        <label class="lbl">Monto total (Bs)
          <input class="inp monto" name="monto" inputmode="decimal" value="${editando ? montoParaCasilla(deuda.monto) : ''}" placeholder="0">
        </label>
        <div class="dos">
          <label class="lbl">Fecha de la deuda<input class="inp" type="date" name="fecha" value="${deuda?.fecha || hoy()}"></label>
          <label class="lbl">${t.fechaLim}<input class="inp" type="date" name="fechaLimite" value="${deuda?.fechaLimite || ''}"></label>
        </div>
        ${editando ? (movInicial ? `<div class="ayuda">El dinero ${lado === 'debo' ? 'entró a' : 'salió de'} la cuenta
          <b>${esc(datos.cuentas.find((c) => c.id === movInicial.cuentaId)?.nombre || '')}</b>.</div>` : '') : `
        <div class="glass tarjeta" style="gap:8px">
          <div class="fila-ajuste">
            <div class="txt"><div class="h-peq">${t.cuentaPregunta}</div></div>
            <label class="interruptor"><input type="checkbox" id="con-cuenta" aria-label="${t.cuentaPregunta}"><span></span></label>
          </div>
          <div class="ayuda">${t.cuentaAyuda}</div>
          <label class="lbl" id="elegir-cuenta" hidden>Cuenta
            <select class="inp" name="cuenta">${datos.cuentas.map((c) => `<option value="${c.id}">${esc(c.nombre)}</option>`).join('')}</select>
          </label>
        </div>`}
        <div class="botones ${editando ? '' : 'uno'}">
          ${editando ? `<button type="button" class="b3d bpeligro" id="eliminar">${icono('basura')}Eliminar</button>` : ''}
          <button type="submit" class="b3d bp">${icono('ok', { grosor: 2.4 })}Guardar</button>
        </div>
      </form>`,
    alAbrir(hoja, cerrar) {
      const form = $(hoja, '#f-deuda');
      const conCuenta = $(hoja, '#con-cuenta');
      if (conCuenta) {
        if (!datos.cuentas.length) conCuenta.disabled = true;
        conCuenta.onchange = () => { $(hoja, '#elegir-cuenta').hidden = !conCuenta.checked; };
      }
      form.onsubmit = async (e) => {
        e.preventDefault();
        const persona = form.persona.value.trim();
        if (!persona) return marcarError(form.persona, 'Escribe el nombre de la persona o lugar.');
        const monto = leerMonto(form.monto.value);
        if (!monto) return marcarError(form.monto, 'Escribe el monto. Ej.: 500 o 1.250,50');
        if (!form.fecha.value) return marcarError(form.fecha, 'Elige la fecha de la deuda.');
        if (editando && monto < estadoDeuda(deuda).pagado) return marcarError(form.monto, `Ya se registraron ${bs(estadoDeuda(deuda).pagado)}: el total no puede ser menor.`);

        const nueva = await guardar('deudas', {
          ...(deuda || {}),
          lado, persona, monto,
          concepto: form.concepto.value.trim(),
          fecha: form.fecha.value,
          fechaLimite: form.fechaLimite.value || null,
        });
        if (movInicial) {
          // Si cambió el monto, el dinero que entró o salió también cambia
          await guardar('movimientos', { ...movInicial, monto, fecha: form.fecha.value });
        } else if (conCuenta && conCuenta.checked) {
          const mov = await guardar('movimientos', {
            clase: 'deudaMov', sub: lado === 'debo' ? 'recibido' : 'prestado',
            deudaId: nueva.id, persona, cuentaId: form.cuenta.value, monto, fecha: form.fecha.value, nota: '',
          });
          await guardar('deudas', { ...nueva, movInicialId: mov.id });
        }
        cerrar();
        aviso('Guardado ✓');
        nav.refrescar();
      };
      const eliminar = $(hoja, '#eliminar');
      if (eliminar) eliminar.onclick = async () => {
        cerrar();
        const ok = await confirmar(`¿Eliminar <b>${esc(deuda.persona)}</b> de la lista? Los pagos y movimientos que ya registraste se mantienen en tus cuentas.`, { si: 'Eliminar', peligro: true });
        if (!ok) return;
        await borrar('deudas', deuda.id);
        aviso('Eliminada');
        nav.refrescar();
      };
    },
  });
}

// ---------- Detalle: historial, pagar/cobrar, editar ----------
function hojaDetalle(deuda) {
  const t = TEXTOS[deuda.lado];
  const e = estadoDeuda(deuda);
  const historial = datos.movimientos.filter((m) => m.deudaId === deuda.id);
  const nombreCuenta = (id) => datos.cuentas.find((c) => c.id === id)?.nombre || 'Cuenta borrada';
  const textoMov = (m) => {
    if (m.clase === 'gasto') return ['Pago', `− ${bs(m.monto)}`];
    if (m.sub === 'recibido') return ['Te prestaron', `+ ${bs(m.monto)}`];
    if (m.sub === 'prestado') return ['Prestaste', `− ${bs(m.monto)}`];
    return ['Cobro', `+ ${bs(m.monto)}`];
  };
  abrirHoja({
    titulo: deuda.persona,
    contenido: `
      <div class="glass tarjeta" style="gap:6px">
        ${deuda.concepto ? `<div class="sub">${esc(deuda.concepto)}</div>` : ''}
        <div class="fila-ajuste">
          <div class="txt"><div class="sub">${deuda.lado === 'debo' ? 'Te falta pagar' : 'Te falta cobrar'}</div>
            <div style="font-size:24px;font-weight:700">${bs(e.pendiente)}</div></div>
          ${etiquetaFecha(deuda, e)}
        </div>
        <div class="bar"><div class="fill ${deuda.lado === 'debo' ? 'verde' : 'morado'}" style="width:${deuda.monto ? Math.round((e.pagado / deuda.monto) * 100) : 0}%"></div></div>
        <div class="sub">${deuda.lado === 'debo' ? 'Pagado' : 'Cobrado'} ${bs(e.pagado)} de ${bs(deuda.monto)} · desde el ${fechaCorta(deuda.fecha)}</div>
      </div>
      ${historial.length ? `
      <div class="h-peq">Historial</div>
      <div class="glass lista">
        ${historial.map((m) => `
          <div class="mov">
            <div class="txt"><div class="t1">${textoMov(m)[0]}</div><div class="t2">${esc(nombreCuenta(m.cuentaId))} · ${fechaCorta(m.fecha)}</div></div>
            <div class="m">${textoMov(m)[1]}</div>
          </div>`).join('')}
      </div>` : ''}
      <div class="botones">
        <button class="b3d bs bsec" id="editar">Editar</button>
        <button class="b3d bp" id="pagar" ${e.saldada ? 'disabled' : ''}>${icono(deuda.lado === 'debo' ? 'gasto' : 'ingreso')}${t.pagar}</button>
      </div>`,
    alAbrir(hoja, cerrar) {
      $(hoja, '#editar').onclick = () => { cerrar(); hojaDeuda({ deuda }); };
      $(hoja, '#pagar').onclick = () => { cerrar(); hojaPago(deuda); };
    },
  });
}

// ---------- Registrar un pago (lo que debo) o un cobro (lo que me deben) ----------
function hojaPago(deuda) {
  const e = estadoDeuda(deuda);
  const esPago = deuda.lado === 'debo';
  if (!datos.cuentas.length) { aviso('Primero crea una cuenta en Mis cuentas.', { error: true }); return; }
  const cuentaSugerida = datos.ajustes.ultimaCuentaGasto && datos.cuentas.some((c) => c.id === datos.ajustes.ultimaCuentaGasto)
    ? datos.ajustes.ultimaCuentaGasto : datos.cuentas[0].id;
  abrirHoja({
    titulo: esPago ? `Pagar a ${deuda.persona}` : `Cobro de ${deuda.persona}`,
    contenido: `
      <form id="f-pago" novalidate style="display:flex;flex-direction:column;gap:12px">
        <div class="ayuda">${esPago
          ? 'El pago se registra como un gasto de <b>Necesidad</b> ("Pago de deudas") y sale de la cuenta que elijas.'
          : 'El dinero entra a la cuenta que elijas. No cuenta como ingreso, porque era tu dinero.'}</div>
        <label class="lbl">Monto (Bs)
          <input class="inp monto" name="monto" inputmode="decimal" value="${montoParaCasilla(e.pendiente)}">
          <span class="ayuda">Falta ${bs(e.pendiente)}. Si es un pago parcial, cambia el monto.</span>
        </label>
        <label class="lbl">${esPago ? 'Pagar desde' : 'Entra a'}
          <select class="inp" name="cuenta">${datos.cuentas.map((c) => `<option value="${c.id}" ${c.id === cuentaSugerida ? 'selected' : ''}>${esc(c.nombre)} · ${esc(bs(saldoCuenta(c.id)))}</option>`).join('')}</select>
        </label>
        <label class="lbl">Fecha<input class="inp" type="date" name="fecha" value="${hoy()}"></label>
        <div class="botones uno"><button type="submit" class="b3d bp">${icono('ok', { grosor: 2.4 })}${esPago ? 'Registrar pago' : 'Registrar cobro'}</button></div>
      </form>`,
    alAbrir(hoja, cerrar) {
      const form = $(hoja, '#f-pago');
      form.onsubmit = async (ev) => {
        ev.preventDefault();
        const monto = leerMonto(form.monto.value);
        if (!monto) return marcarError(form.monto, 'Escribe el monto.');
        if (!form.fecha.value) return marcarError(form.fecha, 'Elige la fecha.');
        if (monto > e.pendiente) {
          const ok = await confirmar(`El monto es mayor a lo que falta (${bs(e.pendiente)}). ¿Registrar igual?`, { si: 'Registrar igual' });
          if (!ok) return;
        }
        if (esPago) {
          const saldo = saldoCuenta(form.cuenta.value);
          if (monto > saldo) {
            const ok = await confirmar(`Esa cuenta tiene ${bs(saldo)}. Con este pago quedará en negativo. ¿Registrar igual?`, { si: 'Registrar igual' });
            if (!ok) return;
          }
          await guardar('movimientos', {
            clase: 'gasto', monto, tipoId: 'deudas', nombreTipo: 'Pago de deudas', grupo: 'necesidad',
            cuentaId: form.cuenta.value, fecha: form.fecha.value, nota: `Pago a ${deuda.persona}`, deudaId: deuda.id,
          });
        } else {
          await guardar('movimientos', {
            clase: 'deudaMov', sub: 'cobro', deudaId: deuda.id, persona: deuda.persona,
            cuentaId: form.cuenta.value, monto, fecha: form.fecha.value, nota: '',
          });
        }
        cerrar();
        const ahora = estadoDeuda(deuda);
        aviso(ahora.saldada ? (esPago ? '¡Deuda pagada por completo! 🎉' : '¡Te pagaron todo! 🎉') : `Registrado ✓ Falta ${bs(ahora.pendiente)}`, { segundos: 3.5 });
        nav.refrescar();
      };
    },
  });
}

// ---------- Ver un movimiento de deuda (desde Inicio) ----------
export function hojaDetalleMovDeuda(m, alCambiar) {
  const deuda = datos.deudas.find((d) => d.id === m.deudaId);
  const titulos = { recibido: 'Te prestaron', prestado: 'Prestaste', cobro: 'Te devolvieron' };
  const cuenta = datos.cuentas.find((c) => c.id === m.cuentaId);
  abrirHoja({
    titulo: titulos[m.sub],
    contenido: `
      <div class="glass tarjeta" style="gap:4px">
        <div style="font-size:24px;font-weight:700">${bs(m.monto)}</div>
        <div class="sub">${esc(deuda ? deuda.persona : m.persona || '')} · ${esc(cuenta ? cuenta.nombre : 'Cuenta borrada')} · ${fechaCorta(m.fecha)}</div>
      </div>
      <div class="botones">
        <button class="b3d bpeligro" id="eliminar">${icono('basura')}Eliminar</button>
        <a class="b3d bs bsec" href="#/deudas" data-cerrar>Ver deudas</a>
      </div>`,
    alAbrir(hoja, cerrar) {
      $(hoja, '#eliminar').onclick = async () => {
        cerrar();
        const ok = await confirmar('¿Eliminar este movimiento? El saldo de la cuenta vuelve a como estaba.', { si: 'Eliminar', peligro: true });
        if (!ok) return;
        await borrar('movimientos', m.id);
        if (deuda && deuda.movInicialId === m.id) await guardar('deudas', { ...deuda, movInicialId: null });
        aviso('Eliminado');
        alCambiar();
      };
    },
  });
}
