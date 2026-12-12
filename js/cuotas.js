// =========================================================
// cuotas.js · Plan de pagos de una deuda (o de un deudor)
//
// Una deuda puede devolverse:
// - en un solo pago (con una fecha límite, o sin fecha),
// - en cuotas semanales o mensuales,
// - o en cuotas personalizadas (cada una con su fecha y monto).
//
// ¿Qué cuota ya está pagada? Se cuenta "de la más antigua a la más
// nueva": todo lo pagado va cubriendo primero la cuota 1, luego la 2…
// Así los pagos manuales y los automáticos siempre cuadran.
//
// Si la deuda tiene "descontar automáticamente", al llegar la fecha
// de una cuota la app PREGUNTA si se pagó. Si la persona dice "Sí",
// se registra sola el pago (o el cobro). Si no responde, queda
// en la campanita como tarea pendiente.
// =========================================================

import { datos, guardar } from './db.js';
import { hoy, estadoDeuda, sumarDias, sumarMeses, fechaEnMes } from './dinero.js';

// Las cuotas de una deuda: [{ fecha, monto }] ordenadas por fecha.
// Las deudas antiguas (solo con fecha límite) cuentan como 1 cuota.
export function cuotasDe(d) {
  if (d.cuotas && d.cuotas.length) return [...d.cuotas].sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
  if (d.fechaLimite) return [{ fecha: d.fechaLimite, monto: d.monto }];
  return [];
}

// Arma las cuotas semanales o mensuales.
// La última cuota se ajusta para que la suma sea exacta.
export function generarCuotas({ frecuencia, n, primera, montoCuota, total }) {
  const cuotas = [];
  const dia = Number(primera.slice(8, 10));
  let acumulado = 0;
  for (let i = 0; i < n; i++) {
    const fecha = frecuencia === 'semanal'
      ? sumarDias(primera, 7 * i)
      : fechaEnMes(sumarMeses(primera.slice(0, 7), i), dia);
    const monto = i === n - 1 ? total - acumulado : montoCuota;
    acumulado += monto;
    cuotas.push({ fecha, monto });
  }
  return cuotas;
}

// Estado de cada cuota:
// 'pagada' · 'proxima' (todavía no llega, o vence hoy) · 'porConfirmar' (llegó y la app
// debe preguntar) · 'atrasada' (llegó y no se pagó)
export function estadoCuotas(d) {
  const { pagado } = estadoDeuda(d);
  const hoyISO = hoy();
  let acumulado = 0;
  const lista = cuotasDe(d);
  return lista.map((c, i) => {
    const antes = acumulado;
    acumulado += c.monto;
    const falta = Math.max(0, Math.min(c.monto, acumulado - pagado));
    let estado;
    if (falta === 0) estado = 'pagada';
    else if (c.fecha > hoyISO) estado = 'proxima';
    else if (d.auto && !(d.noPagadas && d.noPagadas[c.fecha])) estado = 'porConfirmar';
    else if ((d.noPagadas && d.noPagadas[c.fecha]) || c.fecha < hoyISO) estado = 'atrasada';
    else estado = 'proxima'; // vence hoy y no es automática: todavía no está atrasada
    return { ...c, i, numero: i + 1, total: lista.length, falta, estado, cubiertoAntes: antes };
  });
}

// La siguiente cuota sin pagar (o null)
export function siguienteCuota(d) {
  return estadoCuotas(d).find((c) => c.estado !== 'pagada') || null;
}

// Todas las cuotas que la app debe preguntar "¿se pagó?"
export function cuotasPorConfirmar() {
  const lista = [];
  for (const d of datos.deudas) {
    if (!d.auto || estadoDeuda(d).saldada) continue;
    for (const c of estadoCuotas(d)) if (c.estado === 'porConfirmar') lista.push({ deuda: d, cuota: c });
  }
  return lista.sort((a, b) => (a.cuota.fecha < b.cuota.fecha ? -1 : 1));
}

// Registra un pago (lo que debo) o un cobro (lo que me deben)
export async function registrarPagoDeuda(deuda, { monto, cuentaId, fecha }) {
  if (deuda.lado === 'debo') {
    return guardar('movimientos', {
      clase: 'gasto', monto, tipoId: 'deudas', nombreTipo: 'Pago de deudas', grupo: 'necesidad',
      cuentaId, fecha, nota: `Pago a ${deuda.persona}`, deudaId: deuda.id,
    });
  }
  return guardar('movimientos', {
    clase: 'deudaMov', sub: 'cobro', deudaId: deuda.id, persona: deuda.persona,
    cuentaId, monto, fecha, nota: '',
  });
}

// Respuesta a "¿Se pagó la cuota?"
export async function responderCuota(deuda, cuota, sePago) {
  if (sePago) {
    const cuentaId = datos.cuentas.some((c) => c.id === deuda.cuentaAuto) ? deuda.cuentaAuto : datos.cuentas[0]?.id;
    if (!cuentaId) return false;
    await registrarPagoDeuda(deuda, { monto: cuota.falta, cuentaId, fecha: cuota.fecha });
  } else {
    const actual = datos.deudas.find((x) => x.id === deuda.id) || deuda;
    await guardar('deudas', { ...actual, noPagadas: { ...(actual.noPagadas || {}), [cuota.fecha]: true } });
  }
  return true;
}

export const NOMBRE_PLAN = { unico: 'Un solo pago', semanal: 'Semanal', mensual: 'Mensual', personalizado: 'Personalizado' };
