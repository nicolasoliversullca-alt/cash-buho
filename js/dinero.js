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

// Saldo de una cuenta = saldo con el que se creó + lo que entró − lo que salió
export function saldoCuenta(cuentaId) {
  const cuenta = datos.cuentas.find((c) => c.id === cuentaId);
  let saldo = cuenta ? cuenta.saldoInicial || 0 : 0;
  for (const m of datos.movimientos) {
    if (m.clase === 'ingreso') {
      for (const p of m.partes) if (p.cuentaId === cuentaId) saldo += p.monto;
    } else if (m.clase === 'gasto') {
      if (m.cuentaId === cuentaId) saldo -= m.monto;
    } else if (m.clase === 'transferencia') {
      if (m.desdeId === cuentaId) saldo -= m.monto;
      if (m.haciaId === cuentaId) saldo += m.monto;
    }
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
