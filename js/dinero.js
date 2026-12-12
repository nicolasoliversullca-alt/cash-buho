// =========================================================
// dinero.js · Todos los cálculos de dinero
//
// Regla importante: los montos se guardan en CENTAVOS (números
// enteros). Bs 186,50 se guarda como 18650. Así la computadora
// no comete errores de redondeo con los decimales.
// =========================================================

import { datos } from './db.js';

// ---------- Escribir y leer montos ----------

// Convierte lo que escribe la persona ("1.234,50", "1234.5", "6.000") en centavos.
// Devuelve null si no es un número válido.
export function leerMonto(texto) {
  if (texto == null) return null;
  let s = String(texto).trim().replace(/\s/g, '').replace(/^Bs\.?/i, '');
  if (!s) return null;
  if (s.includes(',')) {
    // Estilo boliviano: el punto separa miles y la coma los decimales
    s = s.replace(/\./g, '').replace(',', '.');
  } else {
    const puntos = (s.match(/\./g) || []).length;
    // "6.000" o "1.200.000" → los puntos son de miles
    if (puntos > 1 || /^\d{1,3}\.\d{3}$/.test(s)) s = s.replace(/\./g, '');
  }
  if (!/^\d+(\.\d{0,2})?$/.test(s)) return null;
  const [entero, dec = ''] = s.split('.');
  return Number(entero) * 100 + Number((dec + '00').slice(0, 2));
}

// Muestra centavos como "Bs 2.310,00" (o "Bs 410" si se pide sin decimales y es redondo)
export function bs(centavos, { decimales = 'auto', signo = false } = {}) {
  const negativo = centavos < 0;
  const abs = Math.abs(Math.round(centavos));
  const entero = Math.floor(abs / 100);
  const cent = abs % 100;
  const miles = String(entero).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const conDec = decimales === true || (decimales === 'auto' && cent !== 0);
  const numero = conDec ? `${miles},${String(cent).padStart(2, '0')}` : miles;
  if (negativo) return `− Bs ${numero}`;
  if (signo) return `+ Bs ${numero}`;
  return `Bs ${numero}`;
}

// Para poner un monto dentro de una casilla al editar ("186,5" → "186,50")
export function montoParaCasilla(centavos) {
  if (!centavos) return '';
  const entero = Math.floor(centavos / 100);
  const cent = centavos % 100;
  return cent ? `${entero},${String(cent).padStart(2, '0')}` : String(entero);
}

// ---------- Reparto de un ingreso ----------

// Reparte un monto según los porcentajes. Primero el ahorro, luego
// necesidades y lo que sobra (por redondeo) va a gustos, para que
// la suma sea exacta.
export function repartir(centavos, reparto = datos.ajustes.reparto) {
  const ahorro = Math.round((centavos * reparto.ahorro) / 100);
  const necesidades = Math.round((centavos * reparto.necesidades) / 100);
  const gustos = centavos - ahorro - necesidades;
  return { ahorro, necesidades, gustos };
}

// ---------- Saldos ----------

// Cómo cambia cada movimiento el saldo de las cuentas: lista de [cuentaId, cambio]
export function efectos(m) {
  if (m.clase === 'ingreso') return m.partes.map((p) => [p.cuentaId, p.monto]);
  if (m.clase === 'gasto') return [[m.cuentaId, -m.monto]];
  if (m.clase === 'transferencia') return [[m.desdeId, -m.monto], [m.haciaId, m.monto]];
  if (m.clase === 'deudaMov') {
    // recibido: me prestaron (entra) · prestado: presté (sale) · cobro: me devolvieron (entra)
    return [[m.cuentaId, m.sub === 'prestado' ? -m.monto : m.monto]];
  }
  return [];
}

// Saldo de una cuenta = saldo con el que se creó + lo que entró − lo que salió
export function saldoCuenta(cuentaId) {
  const cuenta = datos.cuentas.find((c) => c.id === cuentaId);
  let saldo = cuenta ? cuenta.saldoInicial || 0 : 0;
  for (const m of datos.movimientos) {
    for (const [id, cambio] of efectos(m)) if (id === cuentaId) saldo += cambio;
  }
  return saldo;
}

export function totalPorTipo(tipo) {
  return datos.cuentas.filter((c) => c.tipo === tipo).reduce((s, c) => s + saldoCuenta(c.id), 0);
}

export function totalEnCuentas() {
  return datos.cuentas.reduce((s, c) => s + saldoCuenta(c.id), 0);
}

// Ahorro apartado = lo que ya tenía + la parte de ahorro de cada ingreso
//                   − los gastos marcados como "Ahorro"
export function ahorroApartado() {
  let total = datos.ajustes.ahorroInicial || 0;
  for (const m of datos.movimientos) {
    if (m.clase === 'ingreso') {
      for (const p of m.partes) if (p.grupo === 'ahorro') total += p.monto;
    } else if (m.clase === 'gasto' && m.grupo === 'ahorro') {
      total -= m.monto;
    }
  }
  return total;
}

// Disponible para gastar = total en cuentas − ahorro apartado
export function disponible() {
  return totalEnCuentas() - ahorroApartado();
}

// ---------- Presupuesto del mes ----------

export function mesActual() {
  return hoy().slice(0, 7); // "2026-12"
}

// Cuánto se asignó a un grupo este mes (por los ingresos) y cuánto se gastó
export function presupuestoDelMes(grupoIngreso, grupoGasto, mes = mesActual()) {
  let asignado = 0;
  let gastado = 0;
  for (const m of datos.movimientos) {
    if (!m.fecha.startsWith(mes)) continue;
    if (m.clase === 'ingreso') {
      for (const p of m.partes) if (p.grupo === grupoIngreso) asignado += p.monto;
    } else if (m.clase === 'gasto' && m.grupo === grupoGasto) {
      gastado += m.monto;
    }
  }
  return { asignado, gastado, queda: asignado - gastado };
}

// ---------- Fechas ----------

// Fecha de hoy en formato "2026-12-11", según la hora del celular
export function hoy() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function nombreMes(fechaISO = hoy()) {
  const [a, m] = fechaISO.split('-');
  const n = MESES[Number(m) - 1];
  return `${n[0].toUpperCase()}${n.slice(1)} ${a}`;
}

// "2026-12-01" → "01/12/2026"
export function fechaCorta(fechaISO) {
  if (!fechaISO) return '';
  const [a, m, d] = fechaISO.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

export function diasDesde(fechaISO) {
  if (!fechaISO) return Infinity;
  return Math.floor((Date.now() - new Date(fechaISO).getTime()) / 86400000);
}

export const NOMBRES_GRUPO = {
  necesidad: 'Necesidad',
  gusto: 'Gusto',
  ahorro: 'Ahorro',
};
export const NOMBRES_PARTE = {
  ahorro: 'Ahorro',
  necesidades: 'Necesidades',
  gustos: 'Gustos',
};
export const NOMBRES_TIPO_CUENTA = {
  efectivo: 'Efectivo',
  banco: 'Banco',
  qr: 'QR',
};

// ---------- Deudas ----------

// Cuánto ya se pagó (o cobró) de una deuda, y cuánto falta
export function estadoDeuda(deuda) {
  let pagado = 0;
  for (const m of datos.movimientos) {
    if (m.deudaId !== deuda.id) continue;
    if (deuda.lado === 'debo' && m.clase === 'gasto') pagado += m.monto;
    if (deuda.lado === 'meDeben' && m.clase === 'deudaMov' && m.sub === 'cobro') pagado += m.monto;
  }
  const pendiente = Math.max(deuda.monto - pagado, 0);
  return { pagado, pendiente, saldada: pendiente === 0 };
}

export function totalDeudas(lado) {
  return datos.deudas.filter((d) => d.lado === lado).reduce((s, d) => s + estadoDeuda(d).pendiente, 0);
}

// ---------- Resumen de un periodo (para Resumen y Reportes) ----------

// Suma todo lo que pasó entre dos fechas (incluidas): "2026-12-01" a "2026-12-31"
export function resumenPeriodo(desde, hasta) {
  const r = {
    ingOrd: 0, ingExtra: 0,
    diezmo: 0, necesidades: 0, gustos: 0, conAhorro: 0,
    ahorroPartes: 0, asignadoNec: 0, asignadoGus: 0,
    porTipo: {},
    otrasEntradas: 0, otrasSalidas: 0,
  };
  for (const m of datos.movimientos) {
    if (m.fecha < desde || m.fecha > hasta) continue;
    if (m.clase === 'ingreso') {
      if (m.subtipo === 'extraordinario') r.ingExtra += m.monto; else r.ingOrd += m.monto;
      for (const p of m.partes) {
        if (p.grupo === 'ahorro') r.ahorroPartes += p.monto;
        if (p.grupo === 'necesidades') r.asignadoNec += p.monto;
        if (p.grupo === 'gustos') r.asignadoGus += p.monto;
      }
    } else if (m.clase === 'gasto') {
      if (m.tipoId === 'diezmo') r.diezmo += m.monto;
      else if (m.grupo === 'gusto') r.gustos += m.monto;
      else if (m.grupo === 'ahorro') r.conAhorro += m.monto;
      else r.necesidades += m.monto;
      r.porTipo[m.nombreTipo] = (r.porTipo[m.nombreTipo] || 0) + m.monto;
    } else if (m.clase === 'deudaMov') {
      if (m.sub === 'prestado') r.otrasSalidas += m.monto; else r.otrasEntradas += m.monto;
    }
  }
  r.ingresos = r.ingOrd + r.ingExtra;
  r.gastos = r.diezmo + r.necesidades + r.gustos + r.conAhorro;
  r.resultado = r.ingresos - r.gastos;
  // Ahorro apartado neto: lo que se apartó menos lo que se usó del ahorro
  r.ahorroNeto = r.ahorroPartes - r.conAhorro;
  // Tasa de ahorro (como en el diseño): lo que quedó ÷ lo que se ganó
  r.tasa = r.ingresos > 0 ? Math.round((r.resultado / r.ingresos) * 100) : null;
  r.entradas = r.ingresos + r.otrasEntradas;
  r.salidas = r.gastos + r.otrasSalidas;
  return r;
}

// Dinero total en cuentas al empezar un día (sin contar los movimientos de ese día)
export function saldoTotalAntesDe(fechaISO) {
  let total = datos.cuentas.reduce((s, c) => s + (c.saldoInicial || 0), 0);
  for (const m of datos.movimientos) {
    if (m.fecha >= fechaISO) continue;
    for (const [, cambio] of efectos(m)) total += cambio;
  }
  return total;
}

// ---------- Más fechas (calendario) ----------

// "2026-12" → 31
export function diasDelMes(mes) {
  const [a, m] = mes.split('-').map(Number);
  return new Date(a, m, 0).getDate();
}

// Fecha de un día del mes; si el mes no tiene ese día (ej. 31 de febrero), usa el último
export function fechaEnMes(mes, dia) {
  return `${mes}-${String(Math.min(dia, diasDelMes(mes))).padStart(2, '0')}`;
}

export function sumarMeses(mes, n) {
  const [a, m] = mes.split('-').map(Number);
  const d = new Date(a, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

// Días entre dos fechas ISO (b − a). Positivo si b es después.
export function diasEntre(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

export function sumarDias(fechaISO, n) {
  const [a, m, d] = fechaISO.split('-').map(Number);
  const f = new Date(Date.UTC(a, m - 1, d + n));
  return f.toISOString().slice(0, 10);
}

const DIAS_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
// "2026-12-01" → "Martes 1 de diciembre"
export function fechaLarga(fechaISO) {
  const [a, m, d] = fechaISO.split('-').map(Number);
  const dia = DIAS_SEMANA[new Date(a, m - 1, d).getDay()];
  return `${dia} ${d} de ${MESES[m - 1]}`;
}

export function nombreMesCorto(mes) {
  const n = MESES[Number(mes.split('-')[1]) - 1];
  return n[0].toUpperCase() + n.slice(1, 3);
}

// "En 3 días", "Hoy", "Mañana", "Venció hace 2 días"
export function cuandoVence(fechaISO) {
  const d = diasEntre(hoy(), fechaISO);
  if (d === 0) return 'Hoy';
  if (d === 1) return 'Mañana';
  if (d > 1) return `En ${d} días`;
  if (d === -1) return 'Venció ayer';
  return `Venció hace ${-d} días`;
}
