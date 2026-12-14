// =========================================================
// Deudas · "Mis deudas" y "Mis deudores", en la misma pantalla
//
// Cómo cuenta el dinero (pensado para que los saldos cuadren):
// - Si te PRESTARON dinero y entró a una cuenta → sube esa cuenta
//   (no es un ingreso: es dinero que hay que devolver).
// - Cada PAGO de tu deuda es un gasto de "Necesidad" (tipo
//   "Pago de deudas"): así aparece en Resumen y Reportes.
// - Si TÚ prestaste dinero de una cuenta → baja esa cuenta
//   (no es un gasto: te lo van a devolver).
// - Cada COBRO que te devuelven → sube la cuenta (no es ingreso).
// - Se puede devolver en un pago o en cuotas (semanal, mensual o
//   personalizado). Las fechas aparecen en la Agenda y en la campanita.
// - Con "descontar automáticamente", al llegar cada fecha la app
//   pregunta si se pagó; si la respuesta es Sí, se registra sola.
// =========================================================

import { datos, guardar, borrar } from '../db.js';
import { bs, leerMonto, montoParaCasilla, hoy, fechaCorta, cuandoVence, diasEntre, estadoDeuda, totalDeudas, saldoCuenta, NOMBRES_TIPO_CUENTA } from '../dinero.js';
import { cabecera, tituloVolver, menuInferior, icono, esc, abrirHoja, confirmar, aviso, marcarError, montoVisible, $ } from '../ui.js';
import { nav } from '../nav.js';
import { hojaCuenta } from './cuentas.js';
import { cuotasDe, generarCuotas, estadoCuotas, siguienteCuota, registrarPagoDeuda, responderCuota, cuotasPorConfirmar, NOMBRE_PLAN } from '../cuotas.js';

const TEXTOS = {
  debo: {
    seccion: 'Mis deudas', stat: 'Mis deudas (pendiente)', agregar: '+ Agregar deuda', nueva: 'Nueva deuda',
    persona: '¿A quién le debes?', ejPersona: 'Ej.: Juan, Banco Unión, Tienda', fechaLim: 'Fecha límite para pagar',
    pagar: 'Registrar pago', vacio: 'No tienes deudas pendientes. 🎉',
    cuentaPregunta: '¿Te prestaron este dinero y entró a una de tus cuentas?',
    cuentaAyuda: 'Si es así, el dinero se suma a esa cuenta (no cuenta como ingreso, porque hay que devolverlo).',
    cuentaElegir: '¿A qué cuenta entró?',
    autoPregunta: 'Descontar automáticamente en cada fecha',
    autoAyuda: 'Cuando llegue la fecha de cada pago, al abrir la app te preguntará si ya pagaste. Si dices <b>Sí</b>, el pago se descuenta solo de esta cuenta.',
    autoCuenta: '¿De qué cuenta se paga?',
  },
  meDeben: {
    seccion: 'Mis deudores', stat: 'Mis deudores (pendiente)', agregar: '+ Agregar deudor', nueva: 'Nuevo deudor',
    persona: '¿Quién te debe?', ejPersona: 'Ej.: María, mi primo', fechaLim: '¿Cuándo quedó en pagarte?',
    pagar: 'Registrar cobro', vacio: 'Nadie te debe dinero.',
    cuentaPregunta: '¿Le prestaste dinero de una de tus cuentas?',
    cuentaAyuda: 'Si es así, el dinero sale de esa cuenta (no cuenta como gasto, porque te lo van a devolver).',
    cuentaElegir: '¿De qué cuenta salió?',
    autoPregunta: 'Sumar el cobro automáticamente en cada fecha',
    autoAyuda: 'Cuando llegue la fecha de cada pago, al abrir la app te preguntará si ya te pagaron. Si dices <b>Sí</b>, el cobro se suma solo a esta cuenta.',
    autoCuenta: '¿A qué cuenta entra?',
  },
};

let verSaldadas = { debo: false, meDeben: false };

export function pintar(raiz, params = {}) {
  raiz.innerHTML = `
  <div class="pantalla">
    ${cabecera()}
    ${tituloVolver('Deudas', 'Mis deudas y mis deudores')}

    <div class="dos" style="gap:8px">
      <div class="glass stat"><div class="n">${TEXTOS.debo.stat}</div><div class="m" style="color:var(--rojo)">${montoVisible(bs(totalDeudas('debo')))}</div></div>
      <div class="glass stat"><div class="n">${TEXTOS.meDeben.stat}</div><div class="m" style="color:var(--azul)">${montoVisible(bs(totalDeudas('meDeben')))}</div></div>
    </div>

    ${seccion('debo')}
    ${seccion('meDeben')}

    <div class="sub" style="font-weight:600;padding:0 4px">Las fechas de pago también aparecen en el calendario de la Agenda y en la campanita de Inicio.</div>
  </div>
  ${menuInferior('inicio')}`;

  raiz.querySelectorAll('[data-agregar]').forEach((b) => { b.onclick = () => hojaDeuda({ lado: b.dataset.agregar }); });
  raiz.querySelectorAll('[data-deuda]').forEach((b) => {
    b.onclick = () => hojaDetalle(datos.deudas.find((d) => d.id === b.dataset.deuda));
  });
  raiz.querySelectorAll('[data-saldadas]').forEach((b) => {
    b.onclick = () => { verSaldadas[b.dataset.saldadas] = !verSaldadas[b.dataset.saldadas]; nav.refrescar(); };
  });

  // Desde la campanita: #/deudas?pagar=<id> abre directamente el pago
  if (params.pagar) {
    const d = datos.deudas.find((x) => x.id === params.pagar);
    history.replaceState(null, '', '#/deudas');
    if (d) setTimeout(() => hojaPago(d), 0);
  }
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

// Etiqueta de color con la próxima fecha (o "Pagada ✓")
function etiquetaFecha(d, e) {
  if (e.saldada) return `<span class="etiqueta verde">${d.lado === 'debo' ? 'Pagada' : 'Cobrada'} ✓</span>`;
  const c = siguienteCuota(d);
  if (!c) return '<span class="etiqueta">Sin fecha</span>';
  const cuota = c.total > 1 ? `Cuota ${c.numero} de ${c.total} · ` : '';
  if (c.estado === 'porConfirmar') return `<span class="etiqueta naranja">${cuota}¿Se pagó? · ${fechaCorta(c.fecha)}</span>`;
  if (c.estado === 'atrasada') return `<span class="etiqueta rojo">${cuota}Atrasada · ${fechaCorta(c.fecha)}</span>`;
  const dias = diasEntre(hoy(), c.fecha);
  return `<span class="etiqueta ${dias <= 7 ? 'naranja' : ''}">${cuota}${cuandoVence(c.fecha)} · ${fechaCorta(c.fecha)}</span>`;
}

function filaDeuda(d) {
  const e = estadoDeuda(d);
  const pct = d.monto ? Math.round((e.pagado / d.monto) * 100) : 0;
  const c = e.saldada ? null : siguienteCuota(d);
  return `
  <button class="deuda" data-deuda="${d.id}">
    <div class="fila">
      <div style="min-width:0">
        <div class="t1">${esc(d.persona)}${d.auto ? ` <span class="etiqueta" style="font-size:calc(10px * var(--e-txt))">auto</span>` : ''}</div>
        ${d.concepto ? `<div class="t2">${esc(d.concepto)}</div>` : ''}
      </div>
      <div class="m" style="color:${d.lado === 'debo' ? 'var(--rojo)' : 'var(--azul)'}">${montoVisible(bs(e.pendiente))}</div>
    </div>
    ${e.pagado > 0 ? `<div class="bar"><div class="fill ${d.lado === 'debo' ? 'verde' : 'morado'}" style="width:${pct}%"></div></div>` : ''}
    <div class="fila">
      ${etiquetaFecha(d, e)}
      <span class="t2">${c && c.total > 1 ? `Cuota ${bs(c.falta)}` : e.pagado > 0 ? `${d.lado === 'debo' ? 'Pagado' : 'Cobrado'} ${bs(e.pagado)} de ${bs(d.monto)}` : `Total ${bs(d.monto)}`}</span>
    </div>
  </button>`;
}

// Botones para elegir una cuenta (con "+ Agregar cuenta")
function chipsCuentas(nombre, elegida) {
  return `
  <div class="chips" data-chips="${nombre}">
    ${datos.cuentas.map((c) => `
      <button type="button" class="b3d chip ${c.id === elegida ? 'sel' : 'bs'}" data-elegir="${c.id}">
        ${esc(c.nombre)}${c.tipo !== 'efectivo' ? `<span class="peq">${NOMBRES_TIPO_CUENTA[c.tipo]}</span>` : ''}
      </button>`).join('')}
    <button type="button" class="b3d chip add" data-nueva-cuenta>+ Agregar cuenta</button>
  </div>
  ${datos.cuentas.length ? '' : '<div class="ayuda">Todavía no tienes cuentas: crea una con "+ Agregar cuenta".</div>'}`;
}

// Un interruptor que se activa tocando toda la fila (más fácil en el celular)
function interruptor(id, texto, marcado) {
  return `
  <label class="fila-ajuste" style="cursor:pointer">
    <div class="txt"><div class="h-peq">${texto}</div></div>
    <span class="interruptor"><input type="checkbox" id="${id}" ${marcado ? 'checked' : ''}><span></span></span>
  </label>`;
}

// ---------- Crear o editar una deuda (o un deudor) ----------
export function hojaDeuda({ lado, deuda } = {}) {
  const editando = !!deuda;
  lado = deuda ? deuda.lado : lado;
  const t = TEXTOS[lado];
  const movInicial = editando && deuda.movInicialId ? datos.movimientos.find((m) => m.id === deuda.movInicialId) : null;
  const primeraCuenta = () => datos.cuentas[0]?.id || null;

  // Lo que se va eligiendo en el formulario
  const planGuardado = deuda?.plan || (deuda?.fechaLimite ? 'unico' : 'unico');
  const f = {
    conCuenta: !!movInicial,
    cuentaMov: movInicial?.cuentaId || primeraCuenta(),
    plan: planGuardado,
    filas: deuda?.plan === 'personalizado' ? cuotasDe(deuda).map((c) => ({ fecha: c.fecha, monto: montoParaCasilla(c.monto) })) : [{ fecha: '', monto: '' }],
    auto: !!deuda?.auto,
    cuentaAuto: deuda?.cuentaAuto && datos.cuentas.some((c) => c.id === deuda.cuentaAuto) ? deuda.cuentaAuto : primeraCuenta(),
  };
  const cuotasG = deuda && (deuda.plan === 'semanal' || deuda.plan === 'mensual') ? cuotasDe(deuda) : null;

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
        <div class="dos">
          <label class="lbl">Monto total (Bs)
            <input class="inp monto" name="monto" inputmode="decimal" value="${editando ? montoParaCasilla(deuda.monto) : ''}" placeholder="0">
          </label>
          <label class="lbl">Fecha de la deuda<input class="inp" type="date" name="fecha" value="${deuda?.fecha || hoy()}"></label>
        </div>

        <div class="glass tarjeta" style="gap:8px">
          ${interruptor('con-cuenta', t.cuentaPregunta, f.conCuenta)}
          <div class="ayuda">${t.cuentaAyuda}</div>
          <div id="elegir-cuenta" ${f.conCuenta ? '' : 'hidden'}>
            <div class="lbl" style="margin-bottom:6px">${t.cuentaElegir}</div>
            <div id="chips-mov">${chipsCuentas('mov', f.cuentaMov)}</div>
          </div>
        </div>

        <div class="glass tarjeta" style="gap:10px">
          <div class="h-peq">¿En cuántos pagos se devolverá?</div>
          <div class="chips" id="planes">
            ${Object.entries(NOMBRE_PLAN).map(([k, n]) => `<button type="button" class="b3d chip ${k === f.plan ? 'sel' : 'bs'}" data-plan="${k}">${n}</button>`).join('')}
          </div>
          <div id="plan-unico" class="lbl">${t.fechaLim} (opcional)
            <input class="inp" type="date" name="fechaLimite" value="${deuda?.plan === 'unico' || !deuda?.plan ? deuda?.fechaLimite || '' : ''}">
          </div>
          <div id="plan-cuotas" style="display:flex;flex-direction:column;gap:10px">
            <div class="dos">
              <label class="lbl">Número de pagos<input class="inp" name="n" inputmode="numeric" maxlength="3" value="${cuotasG ? cuotasG.length : ''}" placeholder="Ej.: 4"></label>
              <label class="lbl">Monto de cada cuota (Bs)<input class="inp" name="montoCuota" inputmode="decimal" value="${cuotasG ? montoParaCasilla(cuotasG[0].monto) : ''}" placeholder="0"></label>
            </div>
            <label class="lbl">Fecha del primer pago<input class="inp" type="date" name="primera" value="${cuotasG ? cuotasG[0].fecha : ''}"></label>
            <div id="vista-cuotas" class="ayuda"></div>
          </div>
          <div id="plan-personalizado" style="display:flex;flex-direction:column;gap:8px">
            <div class="ayuda">Escribe la fecha y el monto de cada pago.</div>
            <div id="filas" style="display:flex;flex-direction:column;gap:8px"></div>
            <button type="button" class="b3d add ancho" id="agregar-fila">+ Agregar pago</button>
            <div id="suma-filas" class="ayuda"></div>
          </div>
        </div>

        <div class="glass tarjeta" style="gap:8px" id="tarjeta-auto">
          ${interruptor('auto', t.autoPregunta, f.auto)}
          <div class="ayuda">${t.autoAyuda}</div>
          <div id="elegir-auto" ${f.auto ? '' : 'hidden'}>
            <div class="lbl" style="margin-bottom:6px">${t.autoCuenta}</div>
            <div id="chips-auto">${chipsCuentas('auto', f.cuentaAuto)}</div>
          </div>
        </div>

        <div class="botones ${editando ? '' : 'uno'}">
          ${editando ? `<button type="button" class="b3d bpeligro" id="eliminar">${icono('basura')}Eliminar</button>` : ''}
          <button type="submit" class="b3d bp">${icono('ok', { grosor: 2.4 })}Guardar</button>
        </div>
      </form>`,
    alAbrir(hoja, cerrar) {
      const form = $(hoja, '#f-deuda');

      // --- Elegir cuentas (botones) ---
      function conectarChips(cont, clave) {
        cont.querySelectorAll('[data-elegir]').forEach((b) => {
          b.onclick = () => { f[clave] = b.dataset.elegir; pintarChips(); };
        });
        cont.querySelector('[data-nueva-cuenta]').onclick = () => hojaCuenta({
          tipo: 'efectivo',
          alGuardar: (c) => { if (c) f[clave] = c.id; pintarChips(); },
        });
      };
      function pintarChips() {
        if (!datos.cuentas.some((c) => c.id === f.cuentaMov)) f.cuentaMov = primeraCuenta();
        if (!datos.cuentas.some((c) => c.id === f.cuentaAuto)) f.cuentaAuto = primeraCuenta();
        $(hoja, '#chips-mov').innerHTML = chipsCuentas('mov', f.cuentaMov);
        $(hoja, '#chips-auto').innerHTML = chipsCuentas('auto', f.cuentaAuto);
        conectarChips($(hoja, '#chips-mov'), 'cuentaMov');
        conectarChips($(hoja, '#chips-auto'), 'cuentaAuto');
      };
      pintarChips();

      $(hoja, '#con-cuenta').onchange = (e) => { f.conCuenta = e.target.checked; $(hoja, '#elegir-cuenta').hidden = !f.conCuenta; };
      $(hoja, '#auto').onchange = (e) => { f.auto = e.target.checked; $(hoja, '#elegir-auto').hidden = !f.auto; };

      // --- Plan de pagos ---
      function mostrarPlan() {
        hoja.querySelectorAll('[data-plan]').forEach((b) => { b.className = `b3d chip ${b.dataset.plan === f.plan ? 'sel' : 'bs'}`; });
        $(hoja, '#plan-unico').hidden = f.plan !== 'unico';
        $(hoja, '#plan-cuotas').hidden = !(f.plan === 'semanal' || f.plan === 'mensual');
        $(hoja, '#plan-personalizado').hidden = f.plan !== 'personalizado';
        if (f.plan === 'semanal' || f.plan === 'mensual') {
          if (!form.primera.value) form.primera.value = sugerirPrimera(form.fecha.value || hoy(), f.plan);
          if (!form.n.value) { form.n.value = f.plan === 'semanal' ? '4' : '3'; calcularCuota(); }
        }
        vistaPrevia();
      };
      hoja.querySelectorAll('[data-plan]').forEach((b) => { b.onclick = () => { f.plan = b.dataset.plan; mostrarPlan(); }; });

      // Si cambia el número de pagos → se calcula la cuota; si cambia la cuota → el número de pagos
      function calcularCuota() {
        const total = leerMonto(form.monto.value) || 0;
        const n = parseInt(form.n.value, 10);
        if (!total || !n || n < 1) return;
        let cuota = Math.ceil(total / n / 100) * 100;
        if (cuota * (n - 1) >= total) cuota = Math.round(total / n);
        form.montoCuota.value = montoParaCasilla(cuota);
      };
      function calcularN() {
        const total = leerMonto(form.monto.value) || 0;
        const cuota = leerMonto(form.montoCuota.value) || 0;
        if (!total || !cuota) return;
        form.n.value = String(Math.max(1, Math.ceil(total / cuota)));
      };
      form.n.addEventListener('input', () => { calcularCuota(); vistaPrevia(); });
      form.montoCuota.addEventListener('input', () => { calcularN(); vistaPrevia(); });
      form.primera.addEventListener('input', vistaPrevia);
      form.monto.addEventListener('input', () => { if (f.plan === 'semanal' || f.plan === 'mensual') calcularCuota(); vistaPrevia(); });

      // Pagos personalizados: una fila por pago
      function pintarFilas() {
        $(hoja, '#filas').innerHTML = f.filas.map((r, i) => `
          <div style="display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) 40px;gap:6px;align-items:center">
            <input class="inp" type="date" data-fila-fecha="${i}" value="${r.fecha}" aria-label="Fecha del pago ${i + 1}">
            <input class="inp" data-fila-monto="${i}" inputmode="decimal" value="${esc(r.monto)}" placeholder="Bs" aria-label="Monto del pago ${i + 1}">
            <button type="button" class="b3d bs cerrar" data-quitar-fila="${i}" aria-label="Quitar pago ${i + 1}" ${f.filas.length === 1 ? 'disabled' : ''}>${icono('cerrar', { grosor: 2.2 })}</button>
          </div>`).join('');
        hoja.querySelectorAll('[data-fila-fecha]').forEach((el) => { el.oninput = () => { f.filas[el.dataset.filaFecha].fecha = el.value; }; });
        hoja.querySelectorAll('[data-fila-monto]').forEach((el) => { el.oninput = () => { f.filas[el.dataset.filaMonto].monto = el.value; sumaFilas(); }; });
        hoja.querySelectorAll('[data-quitar-fila]').forEach((b) => { b.onclick = () => { f.filas.splice(Number(b.dataset.quitarFila), 1); pintarFilas(); }; });
        sumaFilas();
      };
      function sumaFilas() {
        const total = leerMonto(form.monto.value) || 0;
        const suma = f.filas.reduce((s, r) => s + (leerMonto(r.monto) || 0), 0);
        const dif = total - suma;
        $(hoja, '#suma-filas').innerHTML = `Suma de los pagos: <b>${bs(suma)}</b> de ${bs(total)}${dif > 0 ? ` · faltan ${bs(dif)}` : dif < 0 ? ` · <b style="color:var(--rojo)">te pasas por ${bs(-dif)}</b>` : ' ✓'}`;
      };
      $(hoja, '#agregar-fila').onclick = () => {
        const ultima = f.filas[f.filas.length - 1];
        const total = leerMonto(form.monto.value) || 0;
        const falta = total - f.filas.reduce((s, r) => s + (leerMonto(r.monto) || 0), 0);
        f.filas.push({ fecha: ultima && ultima.fecha ? sugerirPrimera(ultima.fecha, 'mensual') : '', monto: falta > 0 ? montoParaCasilla(falta) : '' });
        pintarFilas();
      };
      pintarFilas();

      // Lista de cómo quedarían las cuotas
      function vistaPrevia() {
        if (f.plan === 'personalizado') { sumaFilas(); return; }
        const caja = $(hoja, '#vista-cuotas');
        if (!(f.plan === 'semanal' || f.plan === 'mensual')) return;
        const r = leerCuotasGeneradas();
        if (r.error) { caja.innerHTML = r.error; return; }
        const ult = r.cuotas[r.cuotas.length - 1];
        caja.innerHTML = `${r.cuotas.length} pagos ${f.plan === 'semanal' ? 'semanales' : 'mensuales'}: del <b>${fechaCorta(r.cuotas[0].fecha)}</b> al <b>${fechaCorta(ult.fecha)}</b>.
          ${r.cuotas.length > 1 && ult.monto !== r.cuotas[0].monto ? `El último pago es de <b>${bs(ult.monto)}</b> para completar el total.` : ''}`;
      };
      function leerCuotasGeneradas() {
        const total = leerMonto(form.monto.value) || 0;
        const n = parseInt(form.n.value, 10);
        const montoCuota = leerMonto(form.montoCuota.value);
        if (!total) return { error: 'Escribe primero el monto total.' };
        if (!n || n < 1 || n > 120) return { error: 'Escribe el número de pagos (de 1 a 120).', campo: form.n };
        if (!montoCuota) return { error: 'Escribe el monto de cada cuota.', campo: form.montoCuota };
        if (!form.primera.value) return { error: 'Elige la fecha del primer pago.', campo: form.primera };
        if (montoCuota * (n - 1) >= total) return { error: `Con ${n} cuotas de ${bs(montoCuota)} te pasas del total (${bs(total)}). Baja la cuota o el número de pagos.`, campo: form.montoCuota };
        return { cuotas: generarCuotas({ frecuencia: f.plan, n, primera: form.primera.value, montoCuota, total }) };
      };
      mostrarPlan();

      // --- Guardar ---
      form.onsubmit = async (e) => {
        e.preventDefault();
        const persona = form.persona.value.trim();
        if (!persona) return marcarError(form.persona, 'Escribe el nombre de la persona o lugar.');
        const monto = leerMonto(form.monto.value);
        if (!monto) return marcarError(form.monto, 'Escribe el monto. Ej.: 500 o 1.250,50');
        if (!form.fecha.value) return marcarError(form.fecha, 'Elige la fecha de la deuda.');
        if (editando && monto < estadoDeuda(deuda).pagado) return marcarError(form.monto, `Ya se registraron ${bs(estadoDeuda(deuda).pagado)}: el total no puede ser menor.`);
        if (f.conCuenta && !f.cuentaMov) return marcarError($(hoja, '#chips-mov'), 'Elige la cuenta o crea una.');

        // Las cuotas según el plan elegido
        let cuotas = [];
        if (f.plan === 'unico') {
          if (form.fechaLimite.value) cuotas = [{ fecha: form.fechaLimite.value, monto }];
        } else if (f.plan === 'personalizado') {
          for (let i = 0; i < f.filas.length; i++) {
            const r = f.filas[i];
            const m = leerMonto(r.monto);
            if (!r.fecha) return marcarError($(hoja, `[data-fila-fecha="${i}"]`), `Elige la fecha del pago ${i + 1}.`);
            if (!m) return marcarError($(hoja, `[data-fila-monto="${i}"]`), `Escribe el monto del pago ${i + 1}.`);
            cuotas.push({ fecha: r.fecha, monto: m });
          }
          const suma = cuotas.reduce((s, c) => s + c.monto, 0);
          if (suma !== monto) return marcarError($(hoja, '#suma-filas'), `La suma de los pagos (${bs(suma)}) debe ser igual al total (${bs(monto)}).`);
          cuotas.sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
        } else {
          const r = leerCuotasGeneradas();
          if (r.error) return marcarError(r.campo || form.n, r.error);
          cuotas = r.cuotas;
        }
        if (f.auto && !cuotas.length) return marcarError($(hoja, '#auto'), 'Para descontar automáticamente, elige al menos una fecha de pago.');
        if (f.auto && !f.cuentaAuto) return marcarError($(hoja, '#chips-auto'), 'Elige la cuenta o crea una.');

        // Las respuestas "no se pagó" solo se guardan si esa fecha sigue existiendo
        const noPagadas = Object.fromEntries(Object.entries(deuda?.noPagadas || {}).filter(([fecha]) => cuotas.some((c) => c.fecha === fecha)));

        let nueva = await guardar('deudas', {
          ...(deuda || {}),
          lado, persona, monto,
          concepto: form.concepto.value.trim(),
          fecha: form.fecha.value,
          plan: f.plan,
          cuotas,
          fechaLimite: cuotas.length ? cuotas[cuotas.length - 1].fecha : null,
          auto: f.auto,
          cuentaAuto: f.auto ? f.cuentaAuto : null,
          noPagadas,
        });

        // El dinero que entró (te prestaron) o salió (prestaste) al principio
        if (f.conCuenta) {
          const mov = {
            ...(movInicial || {}),
            clase: 'deudaMov', sub: lado === 'debo' ? 'recibido' : 'prestado',
            deudaId: nueva.id, persona, cuentaId: f.cuentaMov, monto, fecha: form.fecha.value, nota: movInicial?.nota || '',
          };
          const guardado = await guardar('movimientos', mov);
          if (!movInicial) nueva = await guardar('deudas', { ...nueva, movInicialId: guardado.id });
        } else if (movInicial) {
          await borrar('movimientos', movInicial.id);
          await guardar('deudas', { ...nueva, movInicialId: null });
        }
        cerrar();
        aviso('Guardado ✓');
        nav.refrescar();
        // Si alguna fecha ya pasó y es automática, preguntar ahora
        if (f.auto) setTimeout(() => preguntarCuotas(), 400);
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

// Fecha sugerida para el primer pago: una semana o un mes después
function sugerirPrimera(desde, plan) {
  const [a, m, d] = desde.split('-').map(Number);
  const f = plan === 'semanal' ? new Date(Date.UTC(a, m - 1, d + 7)) : new Date(Date.UTC(a, m, Math.min(d, 28)));
  return f.toISOString().slice(0, 10);
}

// ---------- Detalle: cuotas, historial, pagar/cobrar, editar ----------
function hojaDetalle(deuda) {
  const t = TEXTOS[deuda.lado];
  const e = estadoDeuda(deuda);
  const cuotas = estadoCuotas(deuda);
  const historial = datos.movimientos.filter((m) => m.deudaId === deuda.id);
  const nombreCuenta = (id) => datos.cuentas.find((c) => c.id === id)?.nombre || 'Cuenta borrada';
  const textoMov = (m) => {
    if (m.clase === 'gasto') return ['Pago', `− ${bs(m.monto)}`];
    if (m.sub === 'recibido') return ['Te prestaron', `+ ${bs(m.monto)}`];
    if (m.sub === 'prestado') return ['Prestaste', `− ${bs(m.monto)}`];
    return ['Cobro', `+ ${bs(m.monto)}`];
  };
  const etiquetaCuota = (c) => ({
    pagada: '<span class="etiqueta verde">Pagada ✓</span>',
    proxima: `<span class="etiqueta ${diasEntre(hoy(), c.fecha) <= 7 ? 'naranja' : ''}">${cuandoVence(c.fecha)}</span>`,
    porConfirmar: `<button class="etiqueta naranja" data-preguntar="${c.fecha}" style="border:0">¿Se pagó? ›</button>`,
    atrasada: '<span class="etiqueta rojo">Atrasada</span>',
  }[c.estado]);
  abrirHoja({
    titulo: deuda.persona,
    contenido: `
      <div class="glass tarjeta" style="gap:6px">
        ${deuda.concepto ? `<div class="sub">${esc(deuda.concepto)}</div>` : ''}
        <div class="fila-ajuste">
          <div class="txt"><div class="sub">${deuda.lado === 'debo' ? 'Te falta pagar' : 'Te falta cobrar'}</div>
            <div style="font-size:calc(24px * var(--e-mon));font-weight:700">${bs(e.pendiente)}</div></div>
          ${etiquetaFecha(deuda, e)}
        </div>
        <div class="bar"><div class="fill ${deuda.lado === 'debo' ? 'verde' : 'morado'}" style="width:${deuda.monto ? Math.round((e.pagado / deuda.monto) * 100) : 0}%"></div></div>
        <div class="sub">${deuda.lado === 'debo' ? 'Pagado' : 'Cobrado'} ${bs(e.pagado)} de ${bs(deuda.monto)} · desde el ${fechaCorta(deuda.fecha)}</div>
        ${deuda.auto ? `<div class="sub">⟳ Automático: ${deuda.lado === 'debo' ? 'se paga desde' : 'entra a'} <b>${esc(nombreCuenta(deuda.cuentaAuto))}</b> cuando confirmes cada fecha.</div>` : ''}
      </div>
      ${cuotas.length > 1 || (cuotas.length === 1 && deuda.plan && deuda.plan !== 'unico') ? `
      <div class="h-peq">Plan de pagos · ${NOMBRE_PLAN[deuda.plan] || ''} (${cuotas.length})</div>
      <div class="glass lista">
        ${cuotas.map((c) => `
          <div class="mov">
            <div class="txt"><div class="t1">Cuota ${c.numero} · ${bs(c.monto)}</div><div class="t2">${fechaCorta(c.fecha)}${c.falta && c.falta < c.monto ? ` · falta ${bs(c.falta)}` : ''}</div></div>
            ${etiquetaCuota(c)}
          </div>`).join('')}
      </div>` : ''}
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
      hoja.querySelectorAll('[data-preguntar]').forEach((b) => {
        b.onclick = () => {
          cerrar();
          const cuota = cuotas.find((c) => c.fecha === b.dataset.preguntar);
          hojaPreguntaCuota({ deuda, cuota }, () => nav.refrescar());
        };
      });
    },
  });
}

// ---------- Registrar un pago (mis deudas) o un cobro (mis deudores) ----------
export function hojaPago(deuda) {
  const e = estadoDeuda(deuda);
  const esPago = deuda.lado === 'debo';
  if (!datos.cuentas.length) { aviso('Primero crea una cuenta en Mis cuentas.', { error: true }); return; }
  const c = siguienteCuota(deuda);
  const montoSugerido = c && c.total > 1 ? c.falta : e.pendiente;
  const preferida = deuda.cuentaAuto || datos.ajustes.ultimaCuentaGasto;
  const cuentaSugerida = preferida && datos.cuentas.some((x) => x.id === preferida) ? preferida : datos.cuentas[0].id;
  abrirHoja({
    titulo: esPago ? `Pagar a ${deuda.persona}` : `Cobro de ${deuda.persona}`,
    contenido: `
      <form id="f-pago" novalidate style="display:flex;flex-direction:column;gap:12px">
        <div class="ayuda">${esPago
          ? 'El pago se registra como un gasto de <b>Necesidad</b> ("Pago de deudas") y sale de la cuenta que elijas.'
          : 'El dinero entra a la cuenta que elijas. No cuenta como ingreso, porque era tu dinero.'}</div>
        <label class="lbl">Monto (Bs)
          <input class="inp monto" name="monto" inputmode="decimal" value="${montoParaCasilla(montoSugerido)}">
          <span class="ayuda">${c && c.total > 1 ? `Cuota ${c.numero} de ${c.total}. ` : ''}Falta ${bs(e.pendiente)} en total. Si es otro monto, cámbialo.</span>
        </label>
        <label class="lbl">${esPago ? 'Pagar desde' : 'Entra a'}
          <select class="inp" name="cuenta">${datos.cuentas.map((x) => `<option value="${x.id}" ${x.id === cuentaSugerida ? 'selected' : ''}>${esc(x.nombre)} · ${esc(bs(saldoCuenta(x.id)))}</option>`).join('')}</select>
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
        }
        await registrarPagoDeuda(deuda, { monto, cuentaId: form.cuenta.value, fecha: form.fecha.value });
        cerrar();
        const ahora = estadoDeuda(deuda);
        aviso(ahora.saldada ? (esPago ? '¡Deuda pagada por completo! 🎉' : '¡Te pagaron todo! 🎉') : `Registrado ✓ Falta ${bs(ahora.pendiente)}`, { segundos: 3.5 });
        nav.refrescar();
      };
    },
  });
}

// ---------- "¿Se pagó la cuota?" (deudas automáticas) ----------
// alTerminar(respondio): respondio es false si la persona eligió "Después"
export function hojaPreguntaCuota({ deuda, cuota }, alTerminar) {
  const esPago = deuda.lado === 'debo';
  const cuenta = datos.cuentas.find((c) => c.id === deuda.cuentaAuto) || datos.cuentas[0];
  const nCuota = cuota.total > 1 ? `la cuota ${cuota.numero} de ${cuota.total}` : 'el pago';
  let respondio = false;
  abrirHoja({
    titulo: esPago ? '¿Pagaste esta cuota?' : '¿Te pagaron esta cuota?',
    contenido: `
      <div class="glass tarjeta" style="flex-direction:row;align-items:center;gap:12px">
        <div class="ico ${esPago ? 'rojo' : 'azul'}" style="width:40px;height:40px">${icono('deudas', { color: '#fff' })}</div>
        <div style="flex-grow:1;min-width:0">
          <div class="h-peq">${esc(deuda.persona)}${deuda.concepto ? ' · ' + esc(deuda.concepto) : ''}</div>
          <div class="sub">${bs(cuota.falta)} · ${fechaCorta(cuota.fecha)} (${cuandoVence(cuota.fecha).toLowerCase()})</div>
        </div>
      </div>
      <div class="texto">${esPago
        ? `El ${fechaCorta(cuota.fecha)} tocaba pagar ${nCuota} a <b>${esc(deuda.persona)}</b>. Si dices <b>Sí</b>, se descuenta ${bs(cuota.falta)} de <b>${esc(cuenta ? cuenta.nombre : '')}</b>.`
        : `El ${fechaCorta(cuota.fecha)} <b>${esc(deuda.persona)}</b> tenía que pagarte ${nCuota}. Si dices <b>Sí</b>, se suma ${bs(cuota.falta)} a <b>${esc(cuenta ? cuenta.nombre : '')}</b>.`}</div>
      <div class="botones">
        <button class="b3d bs bsec" id="no">No se pagó</button>
        <button class="b3d bp" id="si">${icono('ok', { grosor: 2.4 })}Sí, se pagó</button>
      </div>
      <button class="sub centro" data-cerrar style="padding:6px">Preguntar después (queda en la campanita)</button>`,
    alAbrir(hoja, cerrar) {
      const responder = async (sePago) => {
        respondio = true;
        if (sePago && !cuenta) { aviso('Primero crea una cuenta en Mis cuentas.', { error: true }); return; }
        await responderCuota(deuda, cuota, sePago);
        cerrar();
        aviso(sePago ? (esPago ? 'Pago registrado ✓' : 'Cobro registrado ✓') : 'Anotado: quedó como atrasada', { segundos: 3 });
      };
      $(hoja, '#si').onclick = () => responder(true);
      $(hoja, '#no').onclick = () => responder(false);
    },
    alCerrar() { if (alTerminar) alTerminar(respondio); },
  });
}

// Al abrir la app: pregunta una por una las cuotas automáticas cuya fecha llegó.
// Si la persona elige "Después", ya no se pregunta más en esta visita (queda en la campanita).
let yaPreguntado = new Set();
export function preguntarCuotas() {
  const pendiente = cuotasPorConfirmar().find(({ deuda, cuota }) => !yaPreguntado.has(deuda.id + cuota.fecha));
  const ruta = location.hash.split('?')[0] || '#/inicio';
  if (!pendiente || document.querySelector('#capas .velo, .guia') || !['#/inicio', '#/deudas'].includes(ruta)) return;
  yaPreguntado.add(pendiente.deuda.id + pendiente.cuota.fecha);
  hojaPreguntaCuota(pendiente, (respondio) => {
    nav.refrescar();
    if (respondio) setTimeout(preguntarCuotas, 350);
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
        <div style="font-size:calc(24px * var(--e-mon));font-weight:700">${bs(m.monto)}</div>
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
