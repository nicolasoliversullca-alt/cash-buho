// =========================================================
// avisos.js · Lo que muestra la campanita de Inicio
//
// Es la lista de cosas pendientes. Cada aviso desaparece solo
// cuando la acción ya se hizo (se pagó, se confirmó, etc.).
// Como no hay servidor, los avisos se ven al abrir la app.
// =========================================================

import { datos } from './db.js';
import { bs, hoy, mesActual, sumarMeses, fechaEnMes, fechaCorta, diasEntre, cuandoVence, estadoDeuda, presupuestoDelMes } from './dinero.js';
import { estadoEn, aplicaEn } from './programados.js';
import { tocaRecordarRespaldo, textoUltimoRespaldo } from './respaldo.js';
import { cuotasPorConfirmar, siguienteCuota } from './cuotas.js';

const DIAS_ANTES_PAGO = 3;   // avisar pagos fijos desde 3 días antes
const DIAS_ANTES_DEUDA = 7;  // avisar deudas desde 7 días antes

// Cada aviso: { id, icono, color, titulo, texto, acciones: [{ texto, accion, principal }] }
export function listaDeAvisos() {
  const avisos = [];
  const hoyISO = hoy();

  // 1. Ingresos que la Agenda sumó sola: ¿llegaron como se esperaba?
  for (const m of datos.movimientos) {
    if (m.clase !== 'ingreso' || !m.automatico || m.confirmado) continue;
    avisos.push({
      id: 'auto-' + m.id, icono: 'ingreso', color: 'verde',
      titulo: `${m.nombre} se sumó solo`,
      texto: `${bs(m.monto)} el ${fechaCorta(m.fecha)}. ¿Llegó como se esperaba?`,
      acciones: [
        { texto: 'Sí, llegó', accion: { tipo: 'confirmarIngreso', id: m.id }, principal: true },
        { texto: 'Editar', accion: { tipo: 'ir', ruta: `#/ingreso?id=${m.id}` } },
        { texto: 'No llegó', accion: { tipo: 'noLlego', id: m.id } },
      ],
    });
  }

  // 2. Diezmo y ofrendas de los ingresos automáticos
  if (datos.ajustes.ofrecerDiezmo) {
    for (const m of datos.movimientos) {
      if (m.clase !== 'ingreso' || !m.automatico || m.diezmoDescartado) continue;
      if (datos.movimientos.some((g) => g.clase === 'gasto' && g.ingresoId === m.id)) continue;
      avisos.push({
        id: 'diezmo-' + m.id, icono: 'corazon', color: 'verde',
        titulo: 'Registrar diezmo y ofrendas',
        texto: `Del ingreso ${m.nombre} (${bs(m.monto)}).`,
        acciones: [
          { texto: 'Registrar', accion: { tipo: 'ir', ruta: `#/gasto?diezmo=${m.id}` }, principal: true },
          { texto: 'Ahora no', accion: { tipo: 'descartarDiezmo', id: m.id } },
        ],
      });
    }
  }

  // 3. Pagos fijos que vencen pronto o ya vencieron (este mes y el anterior)
  for (const p of datos.programados.filter((x) => x.clase === 'gasto')) {
    for (const mes of [sumarMeses(mesActual(), -1), mesActual()]) {
      if (!aplicaEn(p, mes) || estadoEn(p, mes) !== 'pendiente') continue;
      const fecha = fechaEnMes(mes, p.dia);
      if (diasEntre(hoyISO, fecha) > DIAS_ANTES_PAGO) continue;
      const vencido = fecha < hoyISO;
      avisos.push({
        id: `pago-${p.id}-${mes}`, icono: 'agenda', color: vencido ? 'rojo' : 'naranja',
        titulo: `${p.nombre} · ${bs(p.monto)}`,
        texto: `Pago fijo: ${cuandoVence(fecha).toLowerCase()} (${fechaCorta(fecha)}).`,
        acciones: [
          { texto: 'Pagar', accion: { tipo: 'ir', ruta: `#/gasto?programado=${p.id}&mes=${mes}` }, principal: true },
          { texto: 'Este mes no', accion: { tipo: 'omitirPago', id: p.id, mes } },
        ],
      });
    }
  }

  // 4. Cuotas de deudas automáticas: "¿se pagó?" (si no se respondió al abrir la app)
  for (const { deuda: d, cuota: c } of cuotasPorConfirmar()) {
    const esPago = d.lado === 'debo';
    const nCuota = c.total > 1 ? `Cuota ${c.numero} de ${c.total}` : 'Pago';
    avisos.push({
      id: `cuota-${d.id}-${c.fecha}`, icono: 'deudas', color: esPago ? 'naranja' : 'azul',
      titulo: esPago ? `¿Pagaste a ${d.persona}?` : `¿${d.persona} te pagó?`,
      texto: `${nCuota}: ${bs(c.falta)} · ${fechaCorta(c.fecha)}.`,
      acciones: [
        { texto: 'Sí, se pagó', accion: { tipo: 'cuotaSi', id: d.id, fecha: c.fecha }, principal: true },
        { texto: 'No se pagó', accion: { tipo: 'cuotaNo', id: d.id, fecha: c.fecha } },
      ],
    });
  }

  // 5. Deudas sin automático: la próxima cuota cercana o vencida
  for (const d of datos.deudas) {
    if (d.auto || estadoDeuda(d).saldada) continue;
    const c = siguienteCuota(d);
    if (!c) continue;
    const dias = diasEntre(hoyISO, c.fecha);
    const esPago = d.lado === 'debo';
    if (dias > (esPago ? DIAS_ANTES_DEUDA : DIAS_ANTES_PAGO)) continue;
    const nCuota = c.total > 1 ? `Cuota ${c.numero} de ${c.total} · ` : '';
    avisos.push({
      id: `deuda-${d.id}-${c.fecha}`, icono: 'deudas', color: dias < 0 ? 'rojo' : esPago ? 'naranja' : 'azul',
      titulo: esPago ? `Debes ${bs(c.falta)} a ${d.persona}` : `${d.persona} te debe ${bs(c.falta)}`,
      texto: `${nCuota}${esPago ? 'Fecha de pago' : 'Quedó en pagarte'}: ${cuandoVence(c.fecha).toLowerCase()} (${fechaCorta(c.fecha)}).`,
      acciones: [
        { texto: esPago ? 'Pagar' : 'Registrar cobro', accion: { tipo: 'ir', ruta: `#/deudas?pagar=${d.id}` }, principal: true },
        { texto: 'Ver deudas', accion: { tipo: 'ir', ruta: '#/deudas' } },
      ],
    });
  }

  // 6. Respaldo cada 2 semanas
  if (tocaRecordarRespaldo()) {
    avisos.push({
      id: 'respaldo', icono: 'respaldo', color: 'azul',
      titulo: 'Haz un respaldo de tus datos',
      texto: textoUltimoRespaldo(),
      acciones: [
        { texto: 'Hacer respaldo', accion: { tipo: 'respaldo' }, principal: true },
        { texto: 'Mañana', accion: { tipo: 'posponerRespaldo' } },
      ],
    });
  }

  // 7. Gustos del mes al 80% o más
  const g = presupuestoDelMes('gustos', 'gusto');
  if (g.asignado > 0 && g.gastado >= g.asignado * 0.8) {
    const pct = Math.round((g.gastado / g.asignado) * 100);
    avisos.push({
      id: 'gustos', icono: 'alerta', color: g.queda < 0 ? 'rojo' : 'naranja',
      titulo: `Gustos al ${pct}%`,
      texto: g.queda < 0 ? `Te pasaste por ${bs(-g.queda)} este mes.` : `Te quedan ${bs(g.queda)} este mes.`,
      acciones: [{ texto: 'Ver resumen', accion: { tipo: 'ir', ruta: '#/resumen' } }],
    });
  }

  return avisos;
}

// El próximo pago fijo sin pagar (para la tarjeta de Inicio, como en el diseño)
export function proximoPagoFijo() {
  const hoyISO = hoy();
  let mejor = null;
  for (const p of datos.programados.filter((x) => x.clase === 'gasto')) {
    for (const mes of [mesActual(), sumarMeses(mesActual(), 1)]) {
      if (!aplicaEn(p, mes) || estadoEn(p, mes) !== 'pendiente') continue;
      const fecha = fechaEnMes(mes, p.dia);
      if (fecha < hoyISO) continue;
      if (!mejor || fecha < mejor.fecha) mejor = { prog: p, fecha, mes };
    }
  }
  return mejor;
}
