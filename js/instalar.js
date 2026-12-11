// =========================================================
// instalar.js · Botón "Instalar app"
//
// En Android y en Chrome de PC, el navegador avisa cuando la app
// se puede instalar (evento "beforeinstallprompt"). Guardamos ese
// aviso para mostrar nuestro propio botón "Instalar".
// En iPhone no existe ese botón: hay que usar Compartir →
// "Agregar a pantalla de inicio".
// =========================================================

let avisoGuardado = null;
const oyentes = new Set();

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  avisoGuardado = e;
  oyentes.forEach((f) => f());
});
window.addEventListener('appinstalled', () => {
  avisoGuardado = null;
  oyentes.forEach((f) => f());
});

export function sePuedeInstalar() {
  return !!avisoGuardado;
}

export function alCambiarInstalable(funcion) {
  oyentes.add(funcion);
  return () => oyentes.delete(funcion);
}

export async function instalar() {
  if (!avisoGuardado) return false;
  avisoGuardado.prompt();
  const { outcome } = await avisoGuardado.userChoice;
  avisoGuardado = null;
  return outcome === 'accepted';
}

export function yaEstaInstalada() {
  return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}

export function esIPhone() {
  return /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}
