// =========================================================
// Reportes · como en el diseño:
// - Estado de resultados: ingresos − gastos = resultado.
//   Tasa de ahorro = resultado ÷ ingresos (lo que te quedó de lo que ganaste).
// - Flujo de efectivo: cuánto dinero entró y salió de tus cuentas.
// Por Mes (por semana), Semestre (por mes) o Año (por mes).
// Descargar PDF (imprimir → guardar como PDF) y Exportar Excel.
// =========================================================

import { datos } from '../db.js';
import { bs, hoy, mesActual, nombreMes, sumarMeses, diasDelMes, resumenPeriodo, saldoTotalAntesDe, nombreMesCorto, fechaCorta } from '../dinero.js';
import { cabecera, tituloVolver, menuInferior, icono, esc, aviso, $ } from '../ui.js';
import { nav } from '../nav.js';
import { crearExcel, entregarArchivo } from '../excel.js';

const st = { vista: 'resultados', periodo: 'mes', ref: null };

// Número sin "Bs": gastos con signo menos, como en el diseño (−288)
const num = (c) => (c === 0 ? '0' : bs(c).replace('Bs ', '').replace('+ ', ''));

// ---------- Periodos y columnas ----------
function columnas() {
  const ref = st.ref;
  if (st.periodo === 'mes') {
    const fin = diasDelMes(ref);
    const cols = [];
    for (let s = 0; s * 7 < fin; s++) {
      const d1 = s * 7 + 1;
      const d2 = s === 4 ? fin : Math.min(d1 + 6, fin);
      cols.push({ etq: `S${s + 1}`, desde: `${ref}-${String(d1).padStart(2, '0')}`, hasta: `${ref}-${String(d2).padStart(2, '0')}` });
      if (s === 4) break;
    }
    return cols;
  }
  const anio = ref.slice(0, 4);
  const meses = st.periodo === 'anio'
    ? Array.from({ length: 12 }, (_, i) => i + 1)
    : (Number(ref.slice(5)) <= 6 ? [1, 2, 3, 4, 5, 6] : [7, 8, 9, 10, 11, 12]);
  return meses.map((m) => {
    const mes = `${anio}-${String(m).padStart(2, '0')}`;
    return { etq: nombreMesCorto(mes), desde: `${mes}-01`, hasta: `${mes}-${diasDelMes(mes)}` };
  });
}

function tituloPeriodo() {
  if (st.periodo === 'mes') return nombreMes(`${st.ref}-01`);
  const anio = st.ref.slice(0, 4);
  if (st.periodo === 'anio') return `Año ${anio}`;
  return `${Number(st.ref.slice(5)) <= 6 ? '1er' : '2do'} semestre ${anio}`;
}

const PASO = { mes: 1, semestre: 6, anio: 12 };

function ajustarRef() {
  // Semestre: empieza en enero o julio. Año: en enero.
  const [a, m] = st.ref.split('-').map(Number);
  if (st.periodo === 'semestre') st.ref = `${a}-${m <= 6 ? '01' : '07'}`;
  if (st.periodo === 'anio') st.ref = `${a}-01`;
}

// ---------- Pantalla ----------
export function pintar(raiz) {
  if (!st.ref) st.ref = mesActual();
  ajustarRef();
  const cols = columnas();
  const desde = cols[0].desde;
  const hasta = cols[cols.length - 1].hasta;
  const total = resumenPeriodo(desde, hasta);
  const porCol = cols.map((c) => resumenPeriodo(c.desde, c.hasta));
  const esRes = st.vista === 'resultados';
  const hayFuturo = sumarMeses(st.ref, PASO[st.periodo]) > mesActual();
  const primerRegistro = datos.movimientos.length ? datos.movimientos[datos.movimientos.length - 1].fecha : null;

  raiz.innerHTML = `
  <div class="pantalla">
    ${cabecera()}
    ${tituloVolver('Reportes', primerRegistro ? `Registro desde ${fechaCorta(primerRegistro)}` : 'Todavía no hay registros', '#/resumen')}

    <div class="solo-imprimir" style="margin-bottom:8px">
      <div style="font-size:calc(20px * var(--e-tit));font-weight:700">Cash-Búho · ${esRes ? 'Estado de resultados' : 'Flujo de efectivo'}</div>
      <div>${esc(datos.ajustes.perfil.nombre)} · ${tituloPeriodo()} · en bolivianos (Bs) · generado el ${fechaCorta(hoy())}</div>
    </div>

    <div class="glass tabs no-imprimir">
      <button class="b3d seg ${esRes ? 'sel' : 'bs'}" data-vista="resultados">Estado de resultados</button>
      <button class="b3d seg ${!esRes ? 'sel' : 'bs'}" data-vista="flujo">Flujo de efectivo</button>
    </div>
    <div class="tres no-imprimir">
      ${[['mes', 'Mes', 'por semana'], ['semestre', 'Semestre', 'por mes'], ['anio', 'Año', 'por mes']].map(([id, t, s]) => `
        <button class="b3d seg periodo ${st.periodo === id ? 'sel' : 'bs'}" data-periodo="${id}">${t}<span>${s}</span></button>`).join('')}
    </div>
    <div class="glass selector-mes no-imprimir">
      <button class="b3d bs" id="ant" aria-label="Periodo anterior">${icono('izquierda', { grosor: 2.2 })}</button>
      <div class="t" style="font-size:calc(15px * var(--e-tit))">${tituloPeriodo()}</div>
      <button class="b3d bs" id="sig" aria-label="Periodo siguiente" ${hayFuturo ? 'disabled' : ''}>${icono('derecha', { grosor: 2.2 })}</button>
    </div>

    ${esRes ? `
    <div class="tres">
      <div class="glass stat" style="padding:10px 12px"><div class="n">Ingresos</div><div class="m" style="font-size:calc(15px * var(--e-mon));color:var(--azul)">${bs(total.ingresos)}</div><div class="p">ord. + extra</div></div>
      <div class="glass stat" style="padding:10px 12px"><div class="n">Gastos</div><div class="m" style="font-size:calc(15px * var(--e-mon));color:var(--rojo)">${bs(total.gastos)}</div><div class="p">nec. + gustos + ahorro</div></div>
      <div class="glass stat" style="padding:10px 12px"><div class="n">Resultado</div><div class="m" style="font-size:calc(15px * var(--e-mon));color:${total.resultado < 0 ? 'var(--rojo)' : 'var(--verde-osc)'}">${bs(total.resultado)}</div><div class="p">${total.tasa === null ? 'sin ingresos' : `tasa ${total.tasa}%`}</div></div>
    </div>` : `
    <div class="tres">
      <div class="glass stat" style="padding:10px 12px"><div class="n">Entradas</div><div class="m" style="font-size:calc(15px * var(--e-mon));color:var(--azul)">${bs(total.entradas)}</div><div class="p">ingresos y cobros</div></div>
      <div class="glass stat" style="padding:10px 12px"><div class="n">Salidas</div><div class="m" style="font-size:calc(15px * var(--e-mon));color:var(--rojo)">${bs(total.salidas)}</div><div class="p">gastos y préstamos</div></div>
      <div class="glass stat" style="padding:10px 12px"><div class="n">Flujo neto</div><div class="m" style="font-size:calc(15px * var(--e-mon));color:${total.entradas - total.salidas < 0 ? 'var(--rojo)' : 'var(--verde-osc)'}">${bs(total.entradas - total.salidas)}</div><div class="p">entradas − salidas</div></div>
    </div>`}

    ${grafico(cols, porCol, esRes)}

    <div class="glass tarjeta" style="padding:14px 14px 10px">
      <div style="display:flex;justify-content:space-between;align-items:baseline">
        <div style="font-size:calc(15px * var(--e-tit));font-weight:700">${esRes ? 'Estado de resultados personal' : 'Flujo de efectivo personal'}</div>
        <div class="sub no-imprimir">en Bs · desliza →</div>
      </div>
      <div class="tabla-scroll">
        <table class="tbl">
          <thead><tr><th>Concepto</th>${cols.map((c) => `<th>${c.etq}</th>`).join('')}<th>Total</th></tr></thead>
          <tbody>${(esRes ? filasResultados(porCol, total) : filasFlujo(cols, porCol, total, desde, hasta))
            .map((f) => `<tr class="${f.clase || ''}"><td>${f.nombre}</td>${f.valores.map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')}</tbody>
        </table>
      </div>
      <div class="sub" style="line-height:1.45;padding-top:4px">${esRes
        ? 'Resultado = ingresos − gastos: lo que te quedó en el periodo. El ahorro apartado neto es la parte de ahorro de tus ingresos, menos lo que usaste del ahorro. Tasa de ahorro = resultado ÷ ingresos.'
        : 'Cuánto dinero entró y salió de tus cuentas. Los préstamos recibidos y los cobros de deudas son entradas; prestar dinero es una salida. Pasar dinero entre tus cuentas no cuenta.'}</div>
    </div>

    <div class="dos no-imprimir">
      <button class="b3d bs bsec" id="pdf" style="font-size:calc(14px * var(--e-bot))">${icono('descargar', { grosor: 2.2 })}Descargar PDF</button>
      <button class="b3d bs bsec" id="excel" style="font-size:calc(14px * var(--e-bot))">${icono('tabla')}Exportar Excel</button>
    </div>
  </div>
  ${menuInferior('resumen')}`;

  conectar(raiz, cols, porCol, total, desde, hasta);
}

function grafico(cols, porCol, esRes) {
  const a = porCol.map((r) => (esRes ? r.ingresos : r.entradas));
  const b = porCol.map((r) => (esRes ? r.gastos : r.salidas));
  const max = Math.max(1, ...a, ...b);
  const alto = (v) => `${Math.round((v / max) * 100)}%`;
  return `
  <div class="glass tarjeta">
    <div style="display:flex;justify-content:space-between;align-items:baseline">
      <div style="font-size:calc(14px * var(--e-tit));font-weight:700">${esRes ? 'Ingresos y gastos' : 'Entradas y salidas'}</div>
      <div style="display:flex;gap:10px;font-size:calc(11px * var(--e-txt));color:var(--texto-2)">
        <span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:var(--azul);margin-right:4px"></span>${esRes ? 'Ingresos' : 'Entradas'}</span>
        <span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:var(--naranja);margin-right:4px"></span>${esRes ? 'Gastos' : 'Salidas'}</span>
      </div>
    </div>
    <div class="barras" role="img" aria-label="${esRes ? 'Ingresos y gastos' : 'Entradas y salidas'} por periodo">
      ${cols.map((_, i) => `<div class="col"><div style="height:${alto(a[i])};background:var(--azul)"></div><div style="height:${alto(b[i])};background:var(--naranja)"></div></div>`).join('')}
    </div>
    <div class="etiquetas-barras">${cols.map((c) => `<div>${c.etq}</div>`).join('')}</div>
  </div>`;
}

// Filas del Estado de resultados: [{ nombre, valores, clase }]
function filasResultados(porCol, total) {
  const todas = [...porCol, total];
  const fila = (nombre, f, clase = 'sub', signo = 1) => ({ nombre, clase, valores: todas.map((r) => num(signo * f(r))) });
  return [
    fila('Ingresos ordinarios', (r) => r.ingOrd),
    fila('Ingresos extraordinarios', (r) => r.ingExtra),
    fila('Total ingresos', (r) => r.ingresos, 'total'),
    fila('Diezmo y ofrendas', (r) => r.diezmo, 'sub', -1),
    fila('Necesidades', (r) => r.necesidades, 'sub', -1),
    fila('Gustos', (r) => r.gustos, 'sub', -1),
    fila('Gastos con ahorro', (r) => r.conAhorro, 'sub', -1),
    fila('Total gastos', (r) => r.gastos, 'total', -1),
    fila('Resultado del periodo', (r) => r.resultado, 'resultado'),
    fila('Ahorro apartado neto', (r) => r.ahorroNeto),
    { nombre: 'Tasa de ahorro', clase: 'sub', valores: todas.map((r) => (r.tasa === null ? '—' : `${r.tasa}%`)) },
  ];
}

function filasFlujo(cols, porCol, total, desde, hasta) {
  const inicial = cols.map((c) => saldoTotalAntesDe(c.desde));
  const todas = [...porCol, total];
  const iniciales = [...inicial, saldoTotalAntesDe(desde)];
  const fila = (nombre, f, clase = 'sub', signo = 1) => ({ nombre, clase, valores: todas.map((r, i) => num(signo * f(r, i))) });
  return [
    { nombre: 'Saldo inicial', clase: 'total', valores: iniciales.map(num) },
    fila('Ingresos', (r) => r.ingresos),
    fila('Préstamos recibidos y cobros', (r) => r.otrasEntradas),
    fila('Total entradas', (r) => r.entradas, 'total'),
    fila('Gastos', (r) => r.gastos, 'sub', -1),
    fila('Préstamos que diste', (r) => r.otrasSalidas, 'sub', -1),
    fila('Total salidas', (r) => r.salidas, 'total', -1),
    fila('Flujo neto', (r) => r.entradas - r.salidas, 'resultado'),
    { nombre: 'Saldo final', clase: 'total', valores: todas.map((r, i) => num(iniciales[i] + r.entradas - r.salidas)) },
  ];
}

function conectar(raiz, cols, porCol, total, desde, hasta) {
  raiz.querySelectorAll('[data-vista]').forEach((b) => { b.onclick = () => { st.vista = b.dataset.vista; nav.refrescar(); }; });
  raiz.querySelectorAll('[data-periodo]').forEach((b) => { b.onclick = () => { st.periodo = b.dataset.periodo; st.ref = mesActual(); nav.refrescar(); }; });
  $(raiz, '#ant').onclick = () => { st.ref = sumarMeses(st.ref, -PASO[st.periodo]); nav.refrescar(); };
  $(raiz, '#sig').onclick = () => { st.ref = sumarMeses(st.ref, PASO[st.periodo]); nav.refrescar(); };

  // PDF: se abre la ventana de imprimir; ahí se elige "Guardar como PDF"
  $(raiz, '#pdf').onclick = () => {
    const tituloAntes = document.title;
    document.title = `Cash-Buho ${st.vista === 'resultados' ? 'Estado de resultados' : 'Flujo de efectivo'} ${tituloPeriodo()}`;
    aviso('Elige "Guardar como PDF" en la ventana que se abre', { segundos: 3 });
    setTimeout(() => { window.print(); document.title = tituloAntes; }, 300);
  };

  // Excel: un archivo con las dos hojas (Estado de resultados y Flujo de efectivo)
  $(raiz, '#excel').onclick = async () => {
    const aNumero = (texto) => {
      if (texto === '—') return '';
      if (texto.endsWith('%')) return texto;
      const negativo = texto.startsWith('−');
      const v = Number(texto.replace('− ', '').replace(/\./g, '').replace(',', '.'));
      return negativo ? -v : v;
    };
    const armar = (filas) => [
      [{ v: 'Cash-Búho', negrita: true }],
      [`${datos.ajustes.perfil.nombre} · ${tituloPeriodo()} · en bolivianos (Bs)`],
      [],
      [{ v: 'Concepto', negrita: true }, ...cols.map((c) => ({ v: c.etq, negrita: true })), { v: 'Total', negrita: true }],
      ...filas.map((f) => {
        const negrita = f.clase === 'total' || f.clase === 'resultado';
        return [{ v: f.nombre, negrita }, ...f.valores.map((v) => ({ v: aNumero(v), negrita }))];
      }),
    ];
    const anchos = [30, ...cols.map(() => 12), 14];
    const blob = crearExcel([
      { nombre: 'Estado de resultados', filas: armar(filasResultados(porCol, total)), anchos },
      { nombre: 'Flujo de efectivo', filas: armar(filasFlujo(cols, porCol, total, desde, hasta)), anchos },
    ]);
    // Sin tildes ni ñ: algunos navegadores no aceptan esas letras en el nombre del archivo
    const limpio = tituloPeriodo().toLowerCase().replace(/ñ/g, 'n').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-');
    const nombre = `cashbuho-reporte-${limpio}.xlsx`;
    if (await entregarArchivo(blob, nombre)) aviso('Excel listo ✓');
  };
}
