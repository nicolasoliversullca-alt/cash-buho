// =========================================================
// Bloqueo · pide el PIN para abrir la app
// =========================================================

import { datos } from '../db.js';
import { pinCorrecto, sesion } from '../seguridad.js';
import { icono, esc, iniciales, aviso, $ } from '../ui.js';
import { nav } from '../nav.js';

export function pintar(raiz) {
  const p = datos.ajustes.perfil;
  raiz.innerHTML = `
  <div class="bloqueo">
    <div class="logo3d"><img src="img/logo.png" alt="Logo de Cash-Búho" width="287" height="180"></div>
    <form class="glass tarjeta" id="f-bloqueo" novalidate style="gap:14px;padding:22px 18px">
      <div class="avatar grande">${esc(iniciales(p.nombre))}</div>
      <div><div class="h">Hola, ${esc(p.nombre.split(' ')[0])}</div><div class="sub">Escribe tu PIN para entrar</div></div>
      <input class="inp pin-inp" id="pin" type="password" inputmode="numeric" maxlength="4" autocomplete="current-password" aria-label="PIN" autofocus>
      <button class="b3d bp" type="submit" style="width:100%">${icono('candado')}Entrar</button>
      <details class="ayuda" style="text-align:left">
        <summary style="cursor:pointer">¿Olvidaste tu PIN?</summary>
        <p>Por seguridad, el PIN no se puede recuperar. Si lo olvidaste, tendrás que borrar los datos
          del sitio en tu navegador e importar tu último respaldo (el respaldo no guarda el PIN).</p>
      </details>
    </form>
  </div>`;

  const form = $(raiz, '#f-bloqueo');
  const campo = $(raiz, '#pin');
  const probar = async () => {
    if (await pinCorrecto(campo.value)) {
      sesion.bloqueada = false;
      nav.refrescar();
    } else {
      campo.value = '';
      campo.classList.add('invalido');
      aviso('PIN incorrecto', { error: true });
    }
  };
  form.onsubmit = (e) => { e.preventDefault(); probar(); };
  campo.addEventListener('input', () => {
    campo.classList.remove('invalido');
    if (campo.value.length === 4) probar();
  });
  setTimeout(() => campo.focus(), 50);
}
