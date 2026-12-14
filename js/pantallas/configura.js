// =========================================================
// Configura tu app · aparece solo la primera vez
// (reemplaza "Crea tu cuenta" del diseño: aquí no hay correo
// ni contraseña, porque los datos viven solo en el celular)
// =========================================================

import { guardarAjuste, pedirAlmacenamientoPersistente } from '../db.js';
import { leerMonto } from '../dinero.js';
import { ponerPin, pinValido } from '../seguridad.js';
import { elegirArchivoParaImportar } from '../respaldo.js';
import { icono, aviso, marcarError as error, $ } from '../ui.js';
import { ir } from '../nav.js';

export function pintar(raiz) {
  raiz.innerHTML = `
  <div class="pantalla sin-menu">
    <header class="cabecera" aria-label="Cash-Búho">
      <div class="logo3d"><img src="img/logo.png" alt="Logo de Cash-Búho" width="287" height="180"></div>
    </header>
    <div class="centro sub" style="margin-top:-6px">Tu dinero, solo para ti</div>

    <form class="glass tarjeta" id="form" novalidate style="gap:12px;padding:18px 18px 20px">
      <div>
        <div style="font-size:calc(22px * var(--e-tit));font-weight:700">Configura tu app</div>
        <div class="ayuda" style="margin-top:4px">Esto se hace una sola vez. Tus datos se guardan solo en este celular:
          no necesitas correo ni contraseña.</div>
      </div>

      <label class="lbl">¿Cómo te llamas?
        <input class="inp" name="nombre" autocomplete="name" placeholder="Ej.: María Pérez" maxlength="60" required>
      </label>

      <div class="dos">
        <label class="lbl">Día de cobro
          <input class="inp" name="diaCobro" inputmode="numeric" placeholder="1 a 31" maxlength="2">
        </label>
        <label class="lbl">Moneda
          <input class="inp" value="Bolivianos" disabled>
        </label>
      </div>
      <div class="ayuda" style="margin-top:-6px">El día del mes en que normalmente recibes tu sueldo o ingreso.</div>

      <label class="lbl">Ciudad (opcional)
        <input class="inp" name="ciudad" autocomplete="address-level2" placeholder="Ej.: Santa Cruz" maxlength="40">
      </label>

      <label class="lbl">¿Ya tienes dinero ahorrado? (opcional)
        <input class="inp" name="ahorro" inputmode="decimal" placeholder="Ej.: 1.500 (o déjalo vacío)">
        <span class="ayuda">Es la parte de tu dinero que ya tienes guardada y no quieres gastar.
          Se mostrará como "Ahorro apartado". Lo puedes cambiar después en Ajustes.</span>
      </label>

      <div class="separador"></div>
      <div>
        <div class="h-peq">PIN de 4 números (opcional)</div>
        <div class="ayuda">Si pones un PIN, la app lo pedirá al abrirse. Si lo olvidas, solo podrás
          recuperar tus datos con un respaldo.</div>
      </div>
      <div class="dos">
        <label class="lbl">PIN
          <input class="inp" name="pin" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" placeholder="••••">
        </label>
        <label class="lbl">Repite el PIN
          <input class="inp" name="pin2" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password" placeholder="••••">
        </label>
      </div>

      <button class="b3d bp" type="submit" style="margin-top:6px">${icono('ok', { grosor: 2.4 })}Empezar</button>
      <button class="b3d bs bsec" type="button" id="importar" style="font-size:calc(14px * var(--e-bot))">
        ${icono('subir', { grosor: 2.2 })}¿Cambiaste de celular? Importar respaldo
      </button>
    </form>

    <div style="display:flex;gap:8px;align-items:flex-start;font-size:calc(12px * var(--e-txt));padding:0 4px">
      ${icono('seguridad', { tam: 16 })}
      <span>Tus datos solo los ves tú. No se envían a internet: se quedan en este celular.</span>
    </div>
  </div>`;

  const form = $(raiz, '#form');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(form));
    const nombre = (f.nombre || '').trim();
    if (!nombre) return error(form.nombre, 'Escribe tu nombre.');

    let diaCobro = null;
    if (f.diaCobro.trim()) {
      diaCobro = Number(f.diaCobro);
      if (!Number.isInteger(diaCobro) || diaCobro < 1 || diaCobro > 31) return error(form.diaCobro, 'El día de cobro va de 1 a 31.');
    }

    let ahorro = 0;
    if (f.ahorro.trim()) {
      ahorro = leerMonto(f.ahorro);
      if (ahorro == null) return error(form.ahorro, 'El ahorro debe ser un número. Ej.: 1.500 o 1500,50');
    }

    if (f.pin || f.pin2) {
      if (!pinValido(f.pin)) return error(form.pin, 'El PIN debe tener 4 números.');
      if (f.pin !== f.pin2) return error(form.pin2, 'Los dos PIN no son iguales.');
    }

    await guardarAjuste('ahorroInicial', ahorro);
    if (f.pin) await ponerPin(f.pin);
    await guardarAjuste('perfil', {
      nombre,
      diaCobro,
      ciudad: (f.ciudad || '').trim(),
      moneda: 'BOB',
      creado: new Date().toISOString(),
    });
    await pedirAlmacenamientoPersistente();
    aviso(`¡Listo, ${nombre.split(' ')[0]}! Ahora crea tus cuentas.`, { segundos: 3.5 });
    ir('#/inicio'); // ahí empieza la guía de bienvenida
  });

  $(raiz, '#importar').onclick = async () => {
    if (await elegirArchivoParaImportar()) ir('#/inicio');
  };
}
