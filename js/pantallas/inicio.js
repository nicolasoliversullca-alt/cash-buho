// =========================================================
// Inicio · disponible para gastar, ahorro apartado, saldos,
// campanita de avisos, accesos (Ingreso, Gasto, Deudas)
// y últimos movimientos
// =========================================================

import { datos, guardar, guardarAjuste, borrar } from '../db.js';
import { bs, disponible, ahorroApartado, totalPorTipo, presupuestoDelMes, nombreMes, fechaCorta, hoy, cuandoVence } from '../dinero.js';
import { cabecera, menuInferior, icono, esc, iniciales, montoVisible, confirmar, aviso, ICONO_CUENTA, $ } from '../ui.js';
import { nav, ir } from '../nav.js';
import { tocaRecordarRespaldo, exportarRespaldo, posponerRecordatorio, textoUltimoRespaldo } from '../respaldo.js';
import { listaDeAvisos, proximoPagoFijo } from '../avisos.js';
import { omitirMes } from '../programados.js';
import { hojaTransferencia } from './cuentas.js';
import { hojaDetalleMovDeuda } from './deudas.js';
import { estadoCuotas, responderCuota } from '../cuotas.js';

let verTodos = false;
let panelAbierto = false;
const CUANTOS = 8;

export function salir() { panelAbierto = false; }

export function pintar(raiz) {
  const perfil = datos.ajustes.perfil;
  const primerNombre = perfil.nombre.split(' ')[0];
  const disp = disponible();
  const movs = datos.movimientos;
  const visibles = verTodos ? movs : movs.slice(0, CUANTOS);
  const sinCuentas = datos.cuentas.length === 0;
  const avisos = listaDeAvisos();

  raiz.innerHTML = `
  <div class="pantalla">
    ${cabecera()}
    <div class="saludo" style="position:relative">
      <a href="#/perfil" aria-label="Mi perfil">
        <div class="avatar">${esc(iniciales(perfil.nombre))}</div>
        <div style="min-width:0">
          <div class="mes">${nombreMes()}</div>
          <div class="hola">Hola, ${esc(primerNombre)}</div>
        </div>
      </a>
      <button class="b3d bs boton-cuadro campana" id="campana" aria-label="Avisos: ${avisos.length} pendientes" aria-expanded="${panelAbierto}">
        ${icono('campana', { tam: 20 })}
        ${avisos.length ? `<span class="globo">${avisos.length}</span>` : ''}
      </button>
      ${panelAbierto ? panelAvisos(avisos) : ''}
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
        <b>3.</b> Cada vez que gastes, toca <b>Gasto</b>.<br>
        <b>4.</b> En <b>Agenda</b> programa tu sueldo y tus pagos fijos.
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

    <div class="tres">
      <a href="#/ingreso" class="b3d bs accion ingreso">${icono('ingreso', { grosor: 2.2 })}Ingreso</a>
      <a href="#/gasto" class="b3d bs accion gasto">${icono('gasto', { grosor: 2.2 })}Gasto</a>
      <a href="#/deudas" class="b3d bs accion deudas">${icono('deudas', { grosor: 2.2 })}Deudas</a>
    </div>

    ${tarjetas()}

    <div class="h" style="margin-top:4px">Últimos movimientos</div>
    <div class="glass lista">
      ${movs.length ? visibles.map(filaMovimiento).join('') : `
        <div class="vacio">Todavía no hay movimientos.<br>Registra tu primer ingreso o gasto con los botones de arriba.</div>`}
    </div>
    ${movs.length > CUANTOS ? `
      <button class="b3d bs bsec" id="ver-todos" style="min-height:44px;font-size:calc(14px * var(--e-bot))">
        ${verTodos ? 'Ver menos' : `Ver todos (${movs.length})`}
      </button>` : ''}
  </div>
  ${menuInferior('inicio')}`;

  conectar(raiz, avisos);
}

// ---------- Campanita: lista desplegable de pendientes ----------
function panelAvisos(avisos) {
  return `
  <div class="glass panel-avisos" role="region" aria-label="Avisos pendientes">
    <div class="tit">Pendientes${avisos.length ? ` (${avisos.length})` : ''}</div>
    ${avisos.length ? avisos.map((a, i) => `
      <div class="aviso-item">
        <div class="ico ${a.color}">${icono(a.icono, { color: '#fff' })}</div>
        <div class="cuerpo">
          <div class="t1">${esc(a.titulo)}</div>
          <div class="t2">${esc(a.texto)}</div>
          <div class="acciones">
            ${a.acciones.map((ac, j) => `<button class="b3d ${ac.principal ? 'bp' : 'bs'}" data-aviso="${i}" data-accion-n="${j}">${esc(ac.texto)}</button>`).join('')}
          </div>
        </div>
      </div>`).join('') : '<div class="vacio">¡Todo al día! No tienes nada pendiente. ✓</div>'}
  </div>`;
}

async function ejecutar(accion) {
  switch (accion.tipo) {
    case 'ir':
      panelAbierto = false;
      ir(accion.ruta);
      return;
    case 'confirmarIngreso': {
      const m = datos.movimientos.find((x) => x.id === accion.id);
      await guardar('movimientos', { ...m, confirmado: true });
      aviso('Listo ✓');
      break;
    }
    case 'noLlego': {
      const m = datos.movimientos.find((x) => x.id === accion.id);
      const ok = await confirmar(`¿Quitar el ingreso <b>${esc(m.nombre)}</b> de ${bs(m.monto)} del ${fechaCorta(m.fecha)}? Los saldos vuelven a como estaban. Si llega después, regístralo con el botón Ingreso.`, { si: 'Quitar', peligro: true });
      if (!ok) return;
      await omitirMes(m.programadoId, m.mesProgramado);
      await borrar('movimientos', m.id);
      aviso('Ingreso quitado');
      break;
    }
    case 'descartarDiezmo': {
      const m = datos.movimientos.find((x) => x.id === accion.id);
      await guardar('movimientos', { ...m, diezmoDescartado: true });
      break;
    }
    case 'cuotaSi':
    case 'cuotaNo': {
      const d = datos.deudas.find((x) => x.id === accion.id);
      const cuota = d && estadoCuotas(d).find((c) => c.fecha === accion.fecha);
      if (!cuota) break;
      if (accion.tipo === 'cuotaSi' && !datos.cuentas.length) { aviso('Primero crea una cuenta.', { error: true }); return; }
      await responderCuota(d, cuota, accion.tipo === 'cuotaSi');
      aviso(accion.tipo === 'cuotaSi' ? 'Registrado ✓' : 'Anotado: quedó como atrasada');
      break;
    }
    case 'omitirPago':
      await omitirMes(accion.id, accion.mes);
      aviso('Marcado: este mes no se paga');
      break;
    case 'respaldo':
      await exportarRespaldo();
      break;
    case 'posponerRespaldo':
      await posponerRecordatorio();
      break;
  }
  nav.refrescar();
}

// Tarjetas de Inicio: respaldo, gustos y el próximo pago fijo (como en el diseño)
function tarjetas() {
  let html = '';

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

  const prox = proximoPagoFijo();
  if (prox) {
    const cuando = cuandoVence(prox.fecha);
    const texto = cuando === 'Hoy' ? 'vence hoy' : cuando === 'Mañana' ? 'vence mañana' : `vence ${cuando.toLowerCase()}`;
    html += `
    <a href="#/agenda" class="glass b3d alerta">
      <div class="ico azul" style="width:32px;height:32px">${icono('agenda', { color: '#fff' })}</div>
      <span style="flex-grow:1">${esc(prox.prog.nombre)} ${texto}</span><b>${montoVisible(bs(prox.prog.monto))}</b>
    </a>`;
  }
  return html;
}

function nombreCuenta(id) {
  const c = datos.cuentas.find((x) => x.id === id);
  return c ? c.nombre : 'Cuenta borrada';
}

const COLOR_GRUPO = { necesidad: 'verde', gusto: 'naranja', ahorro: 'marron' };

export function filaMovimiento(m) {
  const fecha = m.fecha === hoy() ? 'Hoy' : fechaCorta(m.fecha);
  if (m.clase === 'gasto') {
    const esDiezmo = m.tipoId === 'diezmo';
    const titulo = m.nota && !esDiezmo ? m.nota : m.nombreTipo;
    const ic = esDiezmo ? 'corazon' : m.tipoId === 'deudas' ? 'deudas' : 'gasto';
    return `
    <button class="mov" data-mov="${m.id}">
      <div class="ico ${esDiezmo ? 'verde' : m.tipoId === 'deudas' ? 'morado' : COLOR_GRUPO[m.grupo]}">${icono(ic, { color: '#fff' })}</div>
      <div class="txt"><div class="t1">${esc(titulo)}</div><div class="t2">${esc(m.nombreTipo)} · ${esc(nombreCuenta(m.cuentaId))} · ${fecha}</div></div>
      <div class="m menos">${montoVisible(bs(-m.monto))}</div>
    </button>`;
  }
  if (m.clase === 'ingreso') {
    const cuentas = [...new Set(m.partes.map((p) => nombreCuenta(p.cuentaId)))].join(', ');
    return `
    <button class="mov" data-mov="${m.id}">
      <div class="ico naranja">${icono('ingreso', { color: '#fff', grosor: 2.2 })}</div>
      <div class="txt"><div class="t1">${esc(m.nombre)}${m.automatico ? ' <span class="etiqueta verde">auto</span>' : ''}</div><div class="t2">Ingreso${m.subtipo === 'extraordinario' ? ' extra' : ''} · ${esc(cuentas)} · ${fecha}</div></div>
      <div class="m mas">${montoVisible(bs(m.monto, { signo: true }))}</div>
    </button>`;
  }
  if (m.clase === 'deudaMov') {
    const deuda = datos.deudas.find((d) => d.id === m.deudaId);
    const persona = deuda ? deuda.persona : (m.persona || '');
    const textos = {
      recibido: [`Préstamo de ${persona}`, 'Te prestaron'],
      prestado: [`Préstamo a ${persona}`, 'Prestaste'],
      cobro: [`Cobro a ${persona}`, 'Te devolvieron'],
    }[m.sub];
    const sale = m.sub === 'prestado';
    return `
    <button class="mov" data-mov="${m.id}">
      <div class="ico morado">${icono('deudas', { color: '#fff' })}</div>
      <div class="txt"><div class="t1">${esc(textos[0])}</div><div class="t2">${textos[1]} · ${esc(nombreCuenta(m.cuentaId))} · ${fecha}</div></div>
      <div class="m neutro">${montoVisible(sale ? bs(-m.monto) : bs(m.monto, { signo: true }))}</div>
    </button>`;
  }
  return `
  <button class="mov" data-mov="${m.id}">
    <div class="ico azul">${icono('pasar', { color: '#fff' })}</div>
    <div class="txt"><div class="t1">${esc(m.nota || 'Pasar dinero')}</div><div class="t2">${esc(nombreCuenta(m.desdeId))} → ${esc(nombreCuenta(m.haciaId))} · ${fecha}</div></div>
    <div class="m neutro">${montoVisible(bs(m.monto))}</div>
  </button>`;
}

// Al tocar un movimiento: abrir para editar o ver
export function abrirMovimiento(m, alCambiar = nav.refrescar) {
  if (m.clase === 'gasto') ir(`#/gasto?id=${m.id}`);
  else if (m.clase === 'ingreso') ir(`#/ingreso?id=${m.id}`);
  else if (m.clase === 'deudaMov') hojaDetalleMovDeuda(m, alCambiar);
  else hojaTransferencia({ movimiento: m, alGuardar: alCambiar });
}

function conectar(raiz, avisos) {
  $(raiz, '#ojo').onclick = async () => {
    await guardarAjuste('ocultarMontos', !datos.ajustes.ocultarMontos);
    nav.refrescar();
  };
  $(raiz, '#campana').onclick = (e) => {
    e.stopPropagation();
    panelAbierto = !panelAbierto;
    nav.refrescar();
  };
  const panel = $(raiz, '.panel-avisos');
  if (panel) {
    panel.addEventListener('click', (e) => e.stopPropagation());
    // Tocar fuera del panel lo cierra
    setTimeout(() => document.addEventListener('click', function cerrar() {
      document.removeEventListener('click', cerrar);
      if (panelAbierto) { panelAbierto = false; nav.refrescar(); }
    }), 0);
    raiz.querySelectorAll('[data-aviso]').forEach((b) => {
      b.onclick = () => ejecutar(avisos[b.dataset.aviso].acciones[b.dataset.accionN].accion);
    });
  }

  const verBtn = $(raiz, '#ver-todos');
  if (verBtn) verBtn.onclick = () => { verTodos = !verTodos; nav.refrescar(); };

  raiz.querySelectorAll('[data-mov]').forEach((b) => {
    b.onclick = () => abrirMovimiento(datos.movimientos.find((x) => x.id === b.dataset.mov));
  });

  const respaldar = $(raiz, '#respaldar');
  if (respaldar) respaldar.onclick = async () => { if (await exportarRespaldo()) nav.refrescar(); };
  const posponer = $(raiz, '#posponer');
  if (posponer) posponer.onclick = async () => { await posponerRecordatorio(); nav.refrescar(); };
}
