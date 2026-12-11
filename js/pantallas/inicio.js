// =========================================================
// Inicio · disponible para gastar, ahorro apartado, saldos,
// avisos y últimos movimientos
// =========================================================

import { datos, guardarAjuste } from '../db.js';
import { bs, disponible, ahorroApartado, totalPorTipo, presupuestoDelMes, nombreMes, fechaCorta, hoy } from '../dinero.js';
import { cabecera, menuInferior, icono, esc, iniciales, montoVisible, ICONO_CUENTA, $ } from '../ui.js';
import { nav, ir } from '../nav.js';
import { tocaRecordarRespaldo, exportarRespaldo, posponerRecordatorio, textoUltimoRespaldo } from '../respaldo.js';
import { hojaTransferencia } from './cuentas.js';

let verTodos = false;
const CUANTOS = 8;

export function pintar(raiz) {
  const perfil = datos.ajustes.perfil;
  const primerNombre = perfil.nombre.split(' ')[0];
  const disp = disponible();
  const movs = datos.movimientos;
  const visibles = verTodos ? movs : movs.slice(0, CUANTOS);
  const sinCuentas = datos.cuentas.length === 0;

  raiz.innerHTML = `
  <div class="pantalla">
    ${cabecera()}
    <div class="saludo">
      <a href="#/perfil" aria-label="Mi perfil">
        <div class="avatar">${esc(iniciales(perfil.nombre))}</div>
        <div style="min-width:0">
          <div class="mes">${nombreMes()}</div>
          <div class="hola">Hola, ${esc(primerNombre)}</div>
        </div>
      </a>
    </div>

    <div class="oscuro">
      <div class="fila">
        <div class="etq">Disponible para gastar</div>
        <button class="boton-ojo b3d" id="ojo" aria-label="${datos.ajustes.ocultarMontos ? 'Mostrar montos' : 'Ocultar montos'}">
          ${icono(datos.ajustes.ocultarMontos ? 'ojoNo' : 'ojo', { color: '#fff' })}
        </button>
      </div>
      <div class="grande ${disp < 0 ? 'negativo' : ''}">${montoVisible(bs(disp, { decimales: true }))}</div>
      <div class="pie">
        ${icono('candado', { color: '#fff', tam: 14 })}
        <span>Ahorro apartado: <b>${montoVisible(bs(ahorroApartado()))}</b> · no se cuenta aquí</span>
      </div>
    </div>

    ${sinCuentas ? `
    <div class="glass tarjeta">
      <div class="h">Empieza aquí 👋</div>
      <div class="texto">
        <b>1.</b> Crea tus cuentas: dónde tienes tu dinero hoy (billetera, banco, QR).<br>
        <b>2.</b> Cuando recibas dinero, toca <b>Ingreso</b>: la app aparta tu ahorro primero.<br>
        <b>3.</b> Cada vez que gastes, toca <b>Gasto</b>.
      </div>
      <a href="#/cuentas" class="b3d bp">${icono('cuentas')}Crear mis cuentas</a>
    </div>` : `
    <div class="tres">
      ${[['efectivo', 'Efectivo'], ['banco', 'Bancos'], ['qr', 'QR']].map(([tipo, nombre]) => `
      <a href="#/cuentas" class="glass b3d mini-cuenta">
        <div class="ico ${ICONO_CUENTA[tipo].color}">${icono(ICONO_CUENTA[tipo].icono, { color: '#fff' })}</div>
        <div class="n">${nombre}</div>
        <div class="m">${montoVisible(bs(totalPorTipo(tipo)))}</div>
      </a>`).join('')}
    </div>`}

    <div class="dos" style="gap:8px">
      <a href="#/ingreso" class="b3d bs accion ingreso">${icono('ingreso', { grosor: 2.2 })}Ingreso</a>
      <a href="#/gasto" class="b3d bs accion gasto">${icono('gasto', { grosor: 2.2 })}Gasto</a>
    </div>

    ${alertas()}

    <div class="h" style="margin-top:4px">Últimos movimientos</div>
    <div class="glass lista">
      ${movs.length ? visibles.map(filaMovimiento).join('') : `
        <div class="vacio">Todavía no hay movimientos.<br>Registra tu primer ingreso o gasto con los botones de arriba.</div>`}
    </div>
    ${movs.length > CUANTOS ? `
      <button class="b3d bs bsec" id="ver-todos" style="min-height:44px;font-size:14px">
        ${verTodos ? 'Ver menos' : `Ver todos (${movs.length})`}
      </button>` : ''}
  </div>
  ${menuInferior('inicio')}`;

  conectar(raiz);
}

function alertas() {
  let html = '';

  // Recordatorio de respaldo cada 2 semanas
  if (tocaRecordarRespaldo()) {
    html += `
    <div class="glass alerta">
      <div class="ico azul" style="width:32px;height:32px">${icono('respaldo', { color: '#fff' })}</div>
      <div class="cuerpo">
        <b>Haz un respaldo de tus datos.</b> ${textoUltimoRespaldo()}
        Si pierdes el celular, el respaldo es la única forma de recuperarlos.
        <div class="botones">
          <button class="b3d bp" id="respaldar" style="min-height:36px">Hacer respaldo</button>
          <button class="b3d bs" id="posponer">Mañana</button>
        </div>
      </div>
    </div>`;
  }

  // Aviso de gustos: cuánto del 30% de este mes ya se gastó
  const g = presupuestoDelMes('gustos', 'gusto');
  if (g.asignado > 0) {
    const pct = Math.round((g.gastado / g.asignado) * 100);
    if (pct >= 80) {
      const pasado = g.queda < 0;
      html += `
      <div class="glass alerta">
        <div class="ico ${pasado ? 'rojo' : 'naranja'}" style="width:32px;height:32px">${icono('alerta', { color: '#fff', grosor: 2.2 })}</div>
        <span class="cuerpo">${pasado
          ? `<b style="color:var(--rojo)">Gustos al ${pct}%</b> · te pasaste por ${montoVisible(bs(-g.queda))} este mes`
          : `<b style="color:var(--marron)">Gustos al ${pct}%</b> · te quedan ${montoVisible(bs(g.queda))} este mes`}</span>
      </div>`;
    }
  }
  return html;
}

function nombreCuenta(id) {
  const c = datos.cuentas.find((x) => x.id === id);
  return c ? c.nombre : 'Cuenta borrada';
}

const COLOR_GRUPO = { necesidad: 'verde', gusto: 'naranja', ahorro: 'marron' };

function filaMovimiento(m) {
  const fecha = m.fecha === hoy() ? 'Hoy' : fechaCorta(m.fecha);
  if (m.clase === 'gasto') {
    const esDiezmo = m.tipoId === 'diezmo';
    const titulo = m.nota && !esDiezmo ? m.nota : m.nombreTipo;
    return `
    <button class="mov" data-mov="${m.id}">
      <div class="ico ${esDiezmo ? 'verde' : COLOR_GRUPO[m.grupo]}">${icono(esDiezmo ? 'corazon' : 'gasto', { color: '#fff' })}</div>
      <div class="txt"><div class="t1">${esc(titulo)}</div><div class="t2">${esc(m.nombreTipo)} · ${esc(nombreCuenta(m.cuentaId))} · ${fecha}</div></div>
      <div class="m menos">${montoVisible(bs(-m.monto))}</div>
    </button>`;
  }
  if (m.clase === 'ingreso') {
    const cuentas = [...new Set(m.partes.map((p) => nombreCuenta(p.cuentaId)))].join(', ');
    return `
    <button class="mov" data-mov="${m.id}">
      <div class="ico naranja">${icono('ingreso', { color: '#fff', grosor: 2.2 })}</div>
      <div class="txt"><div class="t1">${esc(m.nombre)}</div><div class="t2">Ingreso${m.subtipo === 'extraordinario' ? ' extra' : ''} · ${esc(cuentas)} · ${fecha}</div></div>
      <div class="m mas">${montoVisible(bs(m.monto, { signo: true }))}</div>
    </button>`;
  }
  return `
  <button class="mov" data-mov="${m.id}">
    <div class="ico azul">${icono('pasar', { color: '#fff' })}</div>
    <div class="txt"><div class="t1">${esc(m.nota || 'Pasar dinero')}</div><div class="t2">${esc(nombreCuenta(m.desdeId))} → ${esc(nombreCuenta(m.haciaId))} · ${fecha}</div></div>
    <div class="m neutro">${montoVisible(bs(m.monto))}</div>
  </button>`;
}

function conectar(raiz) {
  $(raiz, '#ojo').onclick = async () => {
    await guardarAjuste('ocultarMontos', !datos.ajustes.ocultarMontos);
    nav.refrescar();
  };
  const verBtn = $(raiz, '#ver-todos');
  if (verBtn) verBtn.onclick = () => { verTodos = !verTodos; nav.refrescar(); };

  raiz.querySelectorAll('[data-mov]').forEach((b) => {
    b.onclick = () => {
      const m = datos.movimientos.find((x) => x.id === b.dataset.mov);
      if (m.clase === 'gasto') ir(`#/gasto?id=${m.id}`);
      else if (m.clase === 'ingreso') ir(`#/ingreso?id=${m.id}`);
      else hojaTransferencia({ movimiento: m, alGuardar: nav.refrescar });
    };
  });

  const respaldar = $(raiz, '#respaldar');
  if (respaldar) respaldar.onclick = async () => { if (await exportarRespaldo()) nav.refrescar(); };
  const posponer = $(raiz, '#posponer');
  if (posponer) posponer.onclick = async () => { await posponerRecordatorio(); nav.refrescar(); };
}
