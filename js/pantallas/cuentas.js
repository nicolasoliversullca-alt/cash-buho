// =========================================================
// Mis cuentas · efectivo, bancos y QR, y pasar dinero entre cuentas
// =========================================================

import { datos, guardar, borrar } from '../db.js';
import { bs, leerMonto, montoParaCasilla, saldoCuenta, totalPorTipo, totalEnCuentas, ahorroApartado, disponible, hoy, NOMBRES_TIPO_CUENTA } from '../dinero.js';
import { cabecera, tituloVolver, menuInferior, icono, esc, abrirHoja, confirmar, aviso, marcarError, montoVisible, ICONO_CUENTA, $ } from '../ui.js';
import { nav } from '../nav.js';

const GRUPOS = [
  { tipo: 'efectivo', titulo: 'Efectivo', agregar: '+ Agregar efectivo', ejemplo: 'Ej.: Billetera, Alcancía' },
  { tipo: 'banco', titulo: 'Cuentas bancarias', agregar: '+ Agregar cuenta bancaria', ejemplo: 'Ej.: Banco Unión, Banco BNB' },
  { tipo: 'qr', titulo: 'Cuentas QR', agregar: '+ Agregar QR', ejemplo: 'Ej.: QR personal, Tigo Money' },
];

export function pintar(raiz) {
  const sinCuentas = datos.cuentas.length === 0;
  raiz.innerHTML = `
  <div class="pantalla">
    ${cabecera()}
    ${tituloVolver('Mis cuentas', `Total en cuentas: <b>${montoVisible(bs(totalEnCuentas()))}</b>`)}

    ${sinCuentas ? `
    <div class="glass tarjeta">
      <div class="h">Empieza aquí 👋</div>
      <div class="texto">Crea una cuenta por cada lugar donde tienes dinero hoy:
        tu <b>billetera</b> (efectivo), tu <b>banco</b> y tu <b>QR</b>.
        En cada una escribe cuánto dinero tienes <b>hoy</b>.</div>
    </div>` : `
    <div class="glass resumen-cuentas">
      <div>Ahorro apartado<b style="color:var(--marron)">${montoVisible(bs(ahorroApartado()))}</b></div>
      <div>Disponible para gastar<b style="color:var(--verde-osc)">${montoVisible(bs(disponible()))}</b></div>
    </div>`}

    ${GRUPOS.map((g) => grupoHTML(g)).join('')}

    <button class="b3d bs bsec" id="pasar" ${datos.cuentas.length < 2 ? 'disabled' : ''}>
      ${icono('pasar')}Pasar dinero entre cuentas
    </button>
    <div class="sub" style="font-weight:600;margin-top:-4px">Ej.: sacar plata del banco a efectivo. No cuenta como gasto.</div>
  </div>
  ${menuInferior('cuentas')}`;

  raiz.querySelectorAll('[data-agregar]').forEach((b) => {
    b.onclick = () => hojaCuenta({ tipo: b.dataset.agregar, alGuardar: nav.refrescar });
  });
  raiz.querySelectorAll('[data-cuenta]').forEach((b) => {
    const cuenta = datos.cuentas.find((c) => c.id === b.dataset.cuenta);
    b.onclick = () => hojaCuenta({ cuenta, alGuardar: nav.refrescar });
  });
  $(raiz, '#pasar').onclick = () => hojaTransferencia({ alGuardar: nav.refrescar });
}

function grupoHTML(g) {
  const cuentas = datos.cuentas.filter((c) => c.tipo === g.tipo);
  const ic = ICONO_CUENTA[g.tipo];
  return `
  <div class="glass tarjeta">
    <div class="cabeza-grupo">
      <div class="ico ${ic.color}">${icono(ic.icono, { color: '#fff' })}</div>
      <div class="n">${g.titulo}</div>
      <div class="m">${montoVisible(bs(totalPorTipo(g.tipo)))}</div>
    </div>
    ${cuentas.length ? `<div>${cuentas.map((c) => `
      <button class="fila-cuenta" data-cuenta="${c.id}">
        <span>${esc(c.nombre)}</span><span>${montoVisible(bs(saldoCuenta(c.id)))}</span>
      </button>`).join('')}</div>` : ''}
    <button class="b3d add ancho" data-agregar="${g.tipo}">${g.agregar}</button>
  </div>`;
}

// ---------- Crear o editar una cuenta ----------
// Se usa aquí y también desde Nuevo gasto / Nuevo ingreso
export function hojaCuenta({ tipo, cuenta, alGuardar }) {
  const editando = !!cuenta;
  tipo = cuenta ? cuenta.tipo : tipo || 'efectivo';
  const g = GRUPOS.find((x) => x.tipo === tipo);
  const saldoActual = editando ? saldoCuenta(cuenta.id) : 0;
  const tieneMovimientos = editando && datos.movimientos.some((m) =>
    m.cuentaId === cuenta.id || m.desdeId === cuenta.id || m.haciaId === cuenta.id || (m.partes || []).some((p) => p.cuentaId === cuenta.id));

  abrirHoja({
    titulo: editando ? 'Editar cuenta' : 'Nueva cuenta',
    contenido: `
      <form id="f-cuenta" novalidate style="display:flex;flex-direction:column;gap:12px">
        <div class="lbl">Tipo de cuenta
          <div class="chips">
            ${GRUPOS.map((x) => `<button type="button" class="b3d chip ${x.tipo === tipo ? 'sel' : 'bs'}" data-tipo="${x.tipo}">${NOMBRES_TIPO_CUENTA[x.tipo]}</button>`).join('')}
          </div>
        </div>
        <label class="lbl">Nombre
          <input class="inp" name="nombre" maxlength="40" value="${esc(cuenta ? cuenta.nombre : '')}" placeholder="${g.ejemplo}">
        </label>
        <label class="lbl">${editando ? 'Saldo actual (Bs)' : '¿Cuánto dinero tiene hoy? (Bs)'}
          <input class="inp monto" name="saldo" inputmode="decimal" value="${editando ? montoParaCasilla(saldoActual) : ''}" placeholder="0">
          <span class="ayuda">${editando
            ? 'Si el saldo no coincide con lo que tienes de verdad, corrígelo aquí.'
            : 'Mira tu billetera o tu app del banco y escribe lo que hay hoy. Si no tiene nada, deja 0.'}</span>
        </label>
        <div class="botones ${editando ? '' : 'uno'}">
          ${editando ? `<button type="button" class="b3d bpeligro" id="eliminar">${icono('basura')}Eliminar</button>` : ''}
          <button type="submit" class="b3d bp">${icono('ok', { grosor: 2.4 })}Guardar</button>
        </div>
      </form>`,
    alAbrir(hoja, cerrar) {
      const form = $(hoja, '#f-cuenta');
      hoja.querySelectorAll('[data-tipo]').forEach((b) => {
        b.onclick = () => {
          tipo = b.dataset.tipo;
          hoja.querySelectorAll('[data-tipo]').forEach((x) => { x.className = `b3d chip ${x.dataset.tipo === tipo ? 'sel' : 'bs'}`; });
          form.nombre.placeholder = GRUPOS.find((x) => x.tipo === tipo).ejemplo;
        };
      });
      form.onsubmit = async (e) => {
        e.preventDefault();
        const nombre = form.nombre.value.trim();
        if (!nombre) return marcarError(form.nombre, 'Ponle un nombre a la cuenta.');
        const saldo = form.saldo.value.trim() ? leerMonto(form.saldo.value) : 0;
        if (saldo == null) return marcarError(form.saldo, 'El saldo debe ser un número. Ej.: 1.250 o 1250,50');
        let guardada;
        if (editando) {
          // Para que el saldo actual sea el escrito, ajustamos el saldo con el que se creó
          const diferencia = saldo - saldoActual;
          guardada = await guardar('cuentas', { ...cuenta, nombre, tipo, saldoInicial: (cuenta.saldoInicial || 0) + diferencia });
        } else {
          guardada = await guardar('cuentas', { nombre, tipo, saldoInicial: saldo });
        }
        cerrar();
        aviso(editando ? 'Cuenta actualizada ✓' : 'Cuenta creada ✓');
        if (alGuardar) alGuardar(guardada);
      };
      const btnEliminar = $(hoja, '#eliminar');
      if (btnEliminar) btnEliminar.onclick = async () => {
        if (tieneMovimientos) {
          aviso('Esta cuenta tiene movimientos. Para eliminarla, primero borra sus movimientos.', { error: true, segundos: 4.5 });
          return;
        }
        cerrar();
        if (await confirmar(`¿Eliminar la cuenta <b>${esc(cuenta.nombre)}</b>?`, { si: 'Eliminar', peligro: true })) {
          await borrar('cuentas', cuenta.id);
          aviso('Cuenta eliminada');
          if (alGuardar) alGuardar(null);
        }
      };
    },
  });
}

// ---------- Pasar dinero entre cuentas ----------
export function hojaTransferencia({ movimiento, alGuardar } = {}) {
  const editando = !!movimiento;
  const opciones = (elegida) => datos.cuentas.map((c) =>
    `<option value="${c.id}" ${c.id === elegida ? 'selected' : ''}>${esc(c.nombre)} · ${esc(bs(saldoCuenta(c.id)))}</option>`).join('');
  const m = movimiento || { desdeId: datos.cuentas[0]?.id, haciaId: datos.cuentas[1]?.id, fecha: hoy(), nota: '' };

  abrirHoja({
    titulo: 'Pasar dinero entre cuentas',
    contenido: `
      <form id="f-pasar" novalidate style="display:flex;flex-direction:column;gap:12px">
        <div class="ayuda">Ej.: sacar plata del banco a tu billetera. Tu dinero total no cambia, por eso no cuenta como gasto.</div>
        <label class="lbl">Sale de<select class="inp" name="desde">${opciones(m.desdeId)}</select></label>
        <label class="lbl">Entra a<select class="inp" name="hacia">${opciones(m.haciaId)}</select></label>
        <label class="lbl">Monto (Bs)
          <input class="inp monto" name="monto" inputmode="decimal" value="${editando ? montoParaCasilla(m.monto) : ''}" placeholder="0">
        </label>
        <div class="dos">
          <label class="lbl">Fecha<input class="inp" type="date" name="fecha" value="${m.fecha}"></label>
          <label class="lbl">Nota<input class="inp" name="nota" maxlength="60" value="${esc(m.nota || '')}" placeholder="Ej.: Cajero"></label>
        </div>
        <div class="botones ${editando ? '' : 'uno'}">
          ${editando ? `<button type="button" class="b3d bpeligro" id="eliminar">${icono('basura')}Eliminar</button>` : ''}
          <button type="submit" class="b3d bp">${icono('pasar')}Pasar dinero</button>
        </div>
      </form>`,
    alAbrir(hoja, cerrar) {
      const form = $(hoja, '#f-pasar');
      form.onsubmit = async (e) => {
        e.preventDefault();
        const desdeId = form.desde.value;
        const haciaId = form.hacia.value;
        if (desdeId === haciaId) return marcarError(form.hacia, 'Elige dos cuentas diferentes.');
        const monto = leerMonto(form.monto.value);
        if (!monto) return marcarError(form.monto, 'Escribe cuánto dinero vas a pasar.');
        if (!form.fecha.value) return marcarError(form.fecha, 'Elige la fecha.');
        const saldoDesde = saldoCuenta(desdeId) + (editando && movimiento.desdeId === desdeId ? movimiento.monto : 0);
        if (monto > saldoDesde) {
          const nombre = datos.cuentas.find((c) => c.id === desdeId).nombre;
          const seguir = await confirmar(`<b>${esc(nombre)}</b> solo tiene ${bs(saldoDesde)}. Si sigues, quedará en negativo. ¿Pasar igual?`, { si: 'Pasar igual' });
          if (!seguir) return;
        }
        await guardar('movimientos', {
          ...(movimiento || {}),
          clase: 'transferencia',
          desdeId, haciaId, monto,
          fecha: form.fecha.value,
          nota: form.nota.value.trim(),
        });
        cerrar();
        aviso('Dinero pasado ✓');
        if (alGuardar) alGuardar();
      };
      const btnEliminar = $(hoja, '#eliminar');
      if (btnEliminar) btnEliminar.onclick = async () => {
        cerrar();
        if (await confirmar('¿Eliminar este paso de dinero? Los saldos de las dos cuentas vuelven a como estaban.', { si: 'Eliminar', peligro: true })) {
          await borrar('movimientos', movimiento.id);
          aviso('Eliminado');
          if (alGuardar) alGuardar();
        }
      };
    },
  });
}
