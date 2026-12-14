// =========================================================
// Mi perfil · datos, PIN, bloquear y borrar todo
// (en el diseño: "Cambiar contraseña" → "Cambiar PIN",
//  "Cerrar sesión" → "Bloquear app",
//  "Borrar cuenta" → "Borrar todos mis datos de este celular")
// =========================================================

import { datos, guardarAjuste, borrarTodo } from '../db.js';
import { cabecera, tituloVolver, menuInferior, icono, esc, iniciales, abrirHoja, aviso, marcarError, $ } from '../ui.js';
import { nav, ir } from '../nav.js';
import { tienePin, ponerPin, quitarPin, pinCorrecto, pinValido, bloquear } from '../seguridad.js';
import { exportarRespaldo } from '../respaldo.js';

export function pintar(raiz) {
  const p = datos.ajustes.perfil;
  const conPin = tienePin();
  raiz.innerHTML = `
  <div class="pantalla">
    ${cabecera()}
    ${tituloVolver('Mi perfil', '', '#/ajustes')}

    <div class="glass tarjeta" style="flex-direction:row;align-items:center;gap:16px">
      <div class="avatar grande">${esc(iniciales(p.nombre))}</div>
      <div style="min-width:0">
        <div style="font-size:calc(20px * var(--e-tit));font-weight:700;overflow-wrap:anywhere">${esc(p.nombre)}</div>
        <div class="sub">${p.ciudad ? esc(p.ciudad) + ' · ' : ''}Bolivianos (Bs)</div>
      </div>
    </div>

    <form class="glass tarjeta" id="f-datos" novalidate style="gap:12px">
      <div class="h">Mis datos</div>
      <label class="lbl">Nombre completo<input class="inp" name="nombre" maxlength="60" value="${esc(p.nombre)}"></label>
      <div class="dos">
        <label class="lbl">Día de cobro<input class="inp" name="diaCobro" inputmode="numeric" maxlength="2" value="${p.diaCobro ?? ''}" placeholder="1 a 31"></label>
        <label class="lbl">Moneda<input class="inp" value="Bolivianos" disabled></label>
      </div>
      <label class="lbl">Ciudad<input class="inp" name="ciudad" maxlength="40" value="${esc(p.ciudad || '')}" placeholder="Ej.: Santa Cruz"></label>
      <button class="b3d bp" type="submit">${icono('ok', { grosor: 2.4 })}Guardar cambios</button>
    </form>

    <form class="glass tarjeta" id="f-pin" novalidate style="gap:12px">
      <div class="h">${conPin ? 'Cambiar PIN' : 'Poner un PIN'}</div>
      <div class="ayuda">${conPin
        ? 'El PIN se pide al abrir la app y al volver después de 5 minutos.'
        : 'Opcional. Con un PIN de 4 números, nadie más puede abrir la app en tu celular.'}</div>
      ${conPin ? '<label class="lbl">PIN actual<input class="inp" name="actual" type="password" inputmode="numeric" maxlength="4" autocomplete="current-password"></label>' : ''}
      <div class="dos">
        <label class="lbl">PIN nuevo<input class="inp" name="nuevo" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password"></label>
        <label class="lbl">Repite el PIN<input class="inp" name="nuevo2" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password"></label>
      </div>
      <button class="b3d bp" type="submit">${icono('candado')}${conPin ? 'Cambiar PIN' : 'Poner PIN'}</button>
      ${conPin ? `<button class="b3d bs bsec" type="button" id="quitar-pin" style="font-size:calc(14px * var(--e-bot))">Quitar el PIN</button>` : ''}
    </form>

    <div class="glass tarjeta" style="gap:12px">
      <div class="h">Seguridad y datos</div>
      <button class="b3d bs bsec" id="bloquear" ${conPin ? '' : 'disabled'}>${icono('salir')}Bloquear app</button>
      ${conPin ? '' : '<div class="ayuda" style="margin-top:-6px">Para bloquear la app, primero pon un PIN.</div>'}
      <button class="b3d bpeligro" id="borrar">${icono('basura')}Borrar todos mis datos de este celular</button>
    </div>
  </div>
  ${menuInferior('ajustes')}`;

  conectar(raiz);
}

function conectar(raiz) {
  const fd = $(raiz, '#f-datos');
  fd.onsubmit = async (e) => {
    e.preventDefault();
    const nombre = fd.nombre.value.trim();
    if (!nombre) return marcarError(fd.nombre, 'Escribe tu nombre.');
    let diaCobro = null;
    if (fd.diaCobro.value.trim()) {
      diaCobro = Number(fd.diaCobro.value);
      if (!Number.isInteger(diaCobro) || diaCobro < 1 || diaCobro > 31) return marcarError(fd.diaCobro, 'El día de cobro va de 1 a 31.');
    }
    await guardarAjuste('perfil', { ...datos.ajustes.perfil, nombre, diaCobro, ciudad: fd.ciudad.value.trim() });
    aviso('Datos guardados ✓');
    nav.refrescar();
  };

  const fp = $(raiz, '#f-pin');
  fp.onsubmit = async (e) => {
    e.preventDefault();
    if (tienePin() && !(await pinCorrecto(fp.actual.value))) return marcarError(fp.actual, 'El PIN actual no es correcto.');
    if (!pinValido(fp.nuevo.value)) return marcarError(fp.nuevo, 'El PIN debe tener 4 números.');
    if (fp.nuevo.value !== fp.nuevo2.value) return marcarError(fp.nuevo2, 'Los dos PIN no son iguales.');
    await ponerPin(fp.nuevo.value);
    aviso('PIN guardado ✓');
    nav.refrescar();
  };

  const quitar = $(raiz, '#quitar-pin');
  if (quitar) quitar.onclick = async () => {
    if (!(await pinCorrecto(fp.actual.value))) return marcarError(fp.actual, 'Para quitar el PIN, escribe primero tu PIN actual.');
    await quitarPin();
    aviso('PIN quitado');
    nav.refrescar();
  };

  $(raiz, '#bloquear').onclick = () => { bloquear(); nav.refrescar(); };
  $(raiz, '#borrar').onclick = hojaBorrarTodo;
}

function hojaBorrarTodo() {
  abrirHoja({
    titulo: 'Borrar todos mis datos',
    contenido: `
      <div class="texto">Se borrarán <b>todas</b> tus cuentas, ingresos, gastos y ajustes de este celular
        (${datos.cuentas.length} cuentas y ${datos.movimientos.length} movimientos). <b>No se puede deshacer.</b></div>
      <div class="texto">Si quieres conservarlos, primero haz un respaldo.</div>
      <button class="b3d bs bsec" id="respaldo-antes">${icono('descargar')}Hacer un respaldo primero</button>
      <label class="lbl">Para confirmar, escribe BORRAR
        <input class="inp" id="confirmacion" autocomplete="off" autocapitalize="characters" placeholder="BORRAR">
      </label>
      <div class="botones">
        <button class="b3d bs bsec" data-cerrar>Cancelar</button>
        <button class="b3d bpeligro" id="si-borrar">${icono('basura')}Borrar todo</button>
      </div>`,
    alAbrir(hoja, cerrar) {
      $(hoja, '#respaldo-antes').onclick = () => exportarRespaldo();
      $(hoja, '#si-borrar').onclick = async () => {
        const campo = $(hoja, '#confirmacion');
        if (campo.value.trim().toUpperCase() !== 'BORRAR') return marcarError(campo, 'Escribe BORRAR para confirmar.');
        await borrarTodo();
        cerrar();
        aviso('Se borraron todos los datos de este celular.');
        ir('#/inicio');
      };
    },
  });
}
