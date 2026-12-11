// =========================================================
// seguridad.js · PIN opcional para abrir la app
//
// El PIN NO se guarda tal cual. Se guarda una "huella" (hash):
// un código que se calcula a partir del PIN y del que no se
// puede sacar el PIN de vuelta. Para comprobar, se calcula la
// huella del PIN escrito y se compara.
//
// Ojo: el PIN evita que otra persona abra la app en tu celular,
// pero los datos en sí no quedan cifrados.
// =========================================================

import { datos, guardarAjuste } from './db.js';

export const sesion = {
  bloqueada: false,
  ocultaDesde: null,
};

// Minutos fuera de la app después de los cuales se pide el PIN otra vez
const MINUTOS_PARA_BLOQUEAR = 5;

function aHex(buffer) {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function huella(pin, sal) {
  const bytes = new TextEncoder().encode(`${sal}:${pin}`);
  return aHex(await crypto.subtle.digest('SHA-256', bytes));
}

export function pinValido(pin) {
  return /^\d{4}$/.test(pin);
}

export function tienePin() {
  return !!datos.ajustes.pin;
}

export async function ponerPin(pin) {
  const sal = aHex(crypto.getRandomValues(new Uint8Array(16)));
  await guardarAjuste('pin', { sal, hash: await huella(pin, sal) });
}

export async function quitarPin() {
  await guardarAjuste('pin', null);
  sesion.bloqueada = false;
}

export async function pinCorrecto(pin) {
  const p = datos.ajustes.pin;
  if (!p) return true;
  return (await huella(pin, p.sal)) === p.hash;
}

export function bloquear() {
  if (tienePin()) sesion.bloqueada = true;
}

// Si la persona sale de la app y vuelve después de un rato, se bloquea
export function vigilarSalidas(alBloquear) {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      sesion.ocultaDesde = Date.now();
    } else if (sesion.ocultaDesde && tienePin() && !sesion.bloqueada) {
      const minutos = (Date.now() - sesion.ocultaDesde) / 60000;
      if (minutos >= MINUTOS_PARA_BLOQUEAR) {
        sesion.bloqueada = true;
        alBloquear();
      }
    }
  });
}
