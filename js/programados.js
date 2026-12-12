// =========================================================
// programados.js · Ingresos fijos y pagos fijos de la Agenda
//
// - INGRESO FIJO (ej.: Sueldo, día 1): cuando llega la fecha, la app
//   lo suma SOLA como un ingreso normal (con su reparto 20/50/30).
//   Queda marcado "automático" para que la persona confirme si llegó;
//   si llegó distinto lo puede editar, y si no llegó, lo puede quitar.
// - PAGO FIJO (ej.: Internet, día 4): NO se paga solo. La app avisa
//   antes de la fecha y, al tocar "Pagar", se registra como gasto.
// =========================================================

import { datos, guardar } from './db.js';
import { hoy, mesActual, fechaEnMes, sumarMeses, repartir } from './dinero.js';

// El movimiento que cumplió un programado en un mes (o undefined)
export function cumplidoEn(prog, mes) {
  return datos.movimientos.find((m) => m.programadoId === prog.id && m.mesProgramado === mes);
}

export function omitidoEn(prog, mes) {
  return !!(prog.omitidos && prog.omitidos[mes]);
}

// ¿Este programado corre en ese mes?
export function aplicaEn(prog, mes) {
  return mes >= prog.desde;
}

// Estado de un programado en un mes: 'hecho', 'omitido' o 'pendiente'
export function estadoEn(prog, mes) {
  if (cumplidoEn(prog, mes)) return 'hecho';
  if (omitidoEn(prog, mes)) return 'omitido';
  return 'pendiente';
}

// Crea los ingresos fijos que ya debieron llegar y todavía no están.
// Se llama al abrir la app y al volver a ella. Devuelve cuántos creó.
export async function sumarIngresosAutomaticos() {
  const hoyISO = hoy();
  let creados = 0;
  for (const prog of datos.programados.filter((p) => p.clase === 'ingreso')) {
    // Revisamos desde el mes en que empezó (como máximo 12 meses atrás)
    let mes = prog.desde < sumarMeses(mesActual(), -12) ? sumarMeses(mesActual(), -12) : prog.desde;
    while (mes <= mesActual()) {
      const fecha = fechaEnMes(mes, prog.dia);
      if (fecha <= hoyISO && estadoEn(prog, mes) === 'pendiente' && cuentasValidas(prog)) {
        const montos = repartir(prog.monto);
        const partes = Object.entries(montos)
          .filter(([, m]) => m > 0)
          .map(([grupo, m]) => ({ grupo, monto: m, cuentaId: prog.cuentas[grupo] }));
        await guardar('movimientos', {
          clase: 'ingreso',
          subtipo: prog.subtipo || 'ordinario',
          casillaId: prog.casillaId || null,
          nombre: prog.nombre,
          monto: prog.monto,
          fecha,
          dePartede: prog.dePartede || '',
          descripcion: 'Sumado automáticamente desde la Agenda',
          modo: 'repartir',
          reparto: datos.ajustes.reparto,
          partes,
          programadoId: prog.id,
          mesProgramado: mes,
          automatico: true,
          confirmado: false,
        });
        creados++;
      }
      mes = sumarMeses(mes, 1);
    }
  }
  return creados;
}

function cuentasValidas(prog) {
  return ['ahorro', 'necesidades', 'gustos'].every((g) => datos.cuentas.some((c) => c.id === prog.cuentas?.[g]));
}

// Marca que en un mes no aplica (ej.: "este mes no llegó el sueldo")
export async function omitirMes(progId, mes) {
  const prog = datos.programados.find((p) => p.id === progId);
  if (!prog) return;
  await guardar('programados', { ...prog, omitidos: { ...(prog.omitidos || {}), [mes]: true } });
}
