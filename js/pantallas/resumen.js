// =========================================================
// Resumen del mes · como en el diseño:
// totales, torta de gastos por tipo, reparto 50/30/20
// y pagos fijos del mes. Solo cuenta lo YA registrado.
// =========================================================

import { datos } from '../db.js';
import { bs, hoy, mesActual, nombreMes, sumarMeses, diasDelMes, fechaEnMes, resumenPeriodo, cuandoVence } from '../dinero.js';
import { cabecera, menuInferior, icono, esc, montoVisible, $ } from '../ui.js';
import { nav, ir } from '../nav.js';
import { estadoEn, aplicaEn } from '../programados.js';

let mes = null;

// Colores de la torta (los del diseño) y gris para "Otros"
const COLORES = ['#D9822B', '#0F7B5F', '#1F4E8C', '#5B3FA6', '#B23A2E', '#8A4B0F'];
const GRIS = '#8A9A92';
const MAX_PORCIONES = 5;

// Número sin "Bs" para la leyenda: 1130 → "1.130"
const num = (c) => bs(c).replace('Bs ', '');

export function pintar(raiz) {
  if (!mes) mes = mesActual();
  const r = resumenPeriodo(`${mes}-01`, `${mes}-${diasDelMes(mes)}`);
  const rep = datos.ajustes.reparto;

  raiz.innerHTML = `
  <div class="pantalla">
    ${cabecera()}
    <div style="display:flex;justify-content:space-between;align-items:center;gap:10px">
      <div>
        <div class="sub" style="font-size:calc(13px * var(--e-txt))">Resumen</div>
        <div style="font-size:calc(22px * var(--e-tit));font-weight:700">${nombreMes(`${mes}-01`)}</div>
      </div>
      <a href="#/reportes" class="glass boton-reportes">${icono('grafico', { grosor: 2.2 })}Reportes</a>
    </div>

    <div class="glass selector-mes" style="padding:4px">
      <button class="b3d bs" id="mes-ant" aria-label="Mes anterior" style="width:40px;height:40px">${icono('izquierda', { grosor: 2.2 })}</button>
      <div class="sub">Cambiar de mes</div>
      <button class="b3d bs" id="mes-sig" aria-label="Mes siguiente" style="width:40px;height:40px" ${mes >= mesActual() ? 'disabled' : ''}>${icono('derecha', { grosor: 2.2 })}</button>
    </div>

    <div class="tres">
      <div class="glass stat"><div class="n">Ingresos</div><div class="m" style="color:var(--verde-osc);font-size:calc(15px * var(--e-mon))">${montoVisible(bs(r.ingresos))}</div></div>
      <div class="glass stat"><div class="n">Gastos</div><div class="m" style="color:var(--rojo);font-size:calc(15px * var(--e-mon))">${montoVisible(bs(r.gastos))}</div></div>
      <div class="glass stat"><div class="n">Ahorro</div><div class="m" style="color:var(--marron);font-size:calc(15px * var(--e-mon))">${montoVisible(bs(r.ahorroNeto))}</div></div>
    </div>

    ${torta(r)}

    <div class="glass tarjeta" style="gap:12px;padding:14px 16px">
      <div style="display:flex;align-items:center;gap:8px;font-size:calc(15px * var(--e-tit));font-weight:700">
        <div class="ico verde" style="width:28px;height:28px">${icono('grafico', { color: '#fff', grosor: 2.2 })}</div>
        Tu reparto ${rep.necesidades} / ${rep.gustos} / ${rep.ahorro}
      </div>
      ${r.ingresos === 0 ? '<div class="sub">Todavía no hay ingresos este mes. Cuando registres uno, aquí verás cuánto te toca para cada grupo.</div>' : ''}
      ${barra(`Necesidades ${rep.necesidades}%`, r.diezmo + r.necesidades, r.asignadoNec, 'verde')}
      ${r.diezmo ? `<div class="sub" style="margin-top:-8px">Incluye diezmo y ofrendas: ${montoVisible(bs(r.diezmo))}</div>` : ''}
      ${barra(`Gustos ${rep.gustos}%`, r.gustos, r.asignadoGus, 'naranja')}
      <div style="display:flex;flex-direction:column;gap:5px">
        <div style="display:flex;justify-content:space-between;font-size:calc(13px * var(--e-txt))"><span>Ahorro ${rep.ahorro}%</span><span>${montoVisible(bs(r.ahorroNeto))} apartado</span></div>
        <div class="bar"><div class="fill marron" style="width:${r.ahorroPartes ? Math.max(0, Math.min(100, Math.round((r.ahorroNeto / r.ahorroPartes) * 100))) : 0}%"></div></div>
        ${r.conAhorro ? `<div class="sub">Usaste ${montoVisible(bs(r.conAhorro))} de tu ahorro este mes.</div>` : ''}
      </div>
    </div>

    ${pagosFijos()}
  </div>
  ${menuInferior('resumen')}`;

  $(raiz, '#mes-ant').onclick = () => { mes = sumarMeses(mes, -1); nav.refrescar(); };
  $(raiz, '#mes-sig').onclick = () => { if (mes < mesActual()) { mes = sumarMeses(mes, 1); nav.refrescar(); } };
  raiz.querySelectorAll('[data-pagar]').forEach((b) => { b.onclick = () => ir(`#/gasto?programado=${b.dataset.pagar}&mes=${mes}`); });
}

function barra(titulo, gastado, asignado, color) {
  const pct = asignado ? Math.round((gastado / asignado) * 100) : 0;
  const pasado = asignado > 0 && gastado > asignado;
  const alerta = pct >= 80;
  return `
  <div style="display:flex;flex-direction:column;gap:5px">
    <div style="display:flex;justify-content:space-between;font-size:calc(13px * var(--e-txt));gap:8px">
      <span>${titulo}</span>
      <span style="${pasado ? 'color:var(--rojo);font-weight:700' : alerta ? 'color:var(--marron);font-weight:700' : ''}">${montoVisible(`${bs(gastado)} de ${num(asignado)}`)}</span>
    </div>
    <div class="bar"><div class="fill ${pasado ? 'rojo' : color}" style="width:${Math.min(100, pct)}%"></div></div>
  </div>`;
}

function torta(r) {
  if (!r.gastos) {
    return `<div class="glass tarjeta"><div class="vacio">Todavía no hay gastos en este mes.</div></div>`;
  }
  // Ordenar los tipos de mayor a menor; "Diezmo y ofrendas" siempre en su propia línea
  let lista = Object.entries(r.porTipo).sort((a, b) => b[1] - a[1]);
  const diezmo = lista.find(([n]) => n === 'Diezmo y ofrendas');
  let visibles = lista.slice(0, MAX_PORCIONES);
  if (diezmo && !visibles.includes(diezmo)) visibles = [...lista.filter((x) => x !== diezmo).slice(0, MAX_PORCIONES - 1), diezmo];
  const otros = lista.filter((x) => !visibles.includes(x)).reduce((s, [, m]) => s + m, 0);
  const porciones = visibles.map(([n, m], i) => ({ n, m, color: COLORES[i % COLORES.length] }));
  if (otros) porciones.push({ n: 'Otros', m: otros, color: GRIS });

  let acum = 0;
  const conic = porciones.map((p) => {
    const ini = (acum / r.gastos) * 100;
    acum += p.m;
    return `${p.color} ${ini.toFixed(2)}% ${((acum / r.gastos) * 100).toFixed(2)}%`;
  }).join(', ');

  return `
  <div class="glass tarjeta" style="flex-direction:row;gap:16px;align-items:center;padding:16px">
    <div class="torta" role="img" aria-label="Gráfico de torta de gastos por tipo" style="background:conic-gradient(${conic})">
      <div class="centro-torta"><div class="n">Gastado</div><div class="m">${montoVisible(num(r.gastos))}</div></div>
    </div>
    <div class="leyenda-torta">
      ${porciones.map((p) => `<div><span><span class="dot" style="background:${p.color}"></span>${esc(p.n)}</span><b>${montoVisible(num(p.m))}</b></div>`).join('')}
    </div>
  </div>`;
}

function pagosFijos() {
  const pagos = datos.programados.filter((p) => p.clase === 'gasto' && aplicaEn(p, mes));
  if (!pagos.length) return '';
  return `
  <div style="display:flex;justify-content:space-between;align-items:center">
    <div class="h">Pagos fijos del mes</div>
    <a href="#/agenda" style="font-size:calc(13px * var(--e-bot));font-weight:700;color:var(--verde-osc)">Ver agenda ›</a>
  </div>
  <div class="glass lista" style="font-size:calc(13px * var(--e-txt))">
    ${pagos.map((p) => {
      const estado = estadoEn(p, mes);
      const fecha = fechaEnMes(mes, p.dia);
      let derecha;
      let color = 'naranja';
      if (estado === 'hecho') { derecha = '<span style="color:var(--verde-osc);font-weight:700">Pagado ✓</span>'; color = 'verde'; }
      else if (estado === 'omitido') { derecha = '<span class="sub">No aplica</span>'; color = 'gris'; }
      else {
        const cuando = cuandoVence(fecha);
        const lejos = fecha > hoy() && !/^(Hoy|Mañana|En [1-7] días)$/.test(cuando);
        if (lejos) color = 'gris';
        derecha = `<button class="b3d bs" data-pagar="${p.id}" style="min-height:32px;padding:0 10px;border-radius:10px;font-size:calc(12px * var(--e-bot));font-weight:700;${fecha < hoy() ? 'color:var(--rojo)' : lejos ? '' : 'color:var(--marron)'}">${lejos ? 'Pendiente' : cuando} · Pagar</button>`;
      }
      return `
      <div class="mov" style="padding:9px 12px">
        <div class="ico ${color}" style="width:28px;height:28px">${icono(color === 'gris' ? 'reloj' : 'agenda', { color: '#fff', tam: 14 })}</div>
        <span style="flex-grow:1">${esc(p.nombre)} · día ${p.dia} · ${montoVisible(bs(p.monto))}</span>${derecha}
      </div>`;
    }).join('')}
  </div>`;
}
