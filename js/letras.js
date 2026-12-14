// =========================================================
// letras.js · Tamaño de las letras (se elige en Ajustes)
//
// Las letras de la app están en 4 grupos. Cada grupo se puede
// agrandar o achicar de 5 en 5 %, pero SOLO entre un mínimo y un
// máximo: así nunca se ve tan chico que no se lea, ni tan grande
// que se salga de las tarjetas o de los botones del diseño.
// (Los límites se probaron en un celular angosto de 360 px.)
// =========================================================

import { datos, guardarAjuste } from './db.js';

export const GRUPOS = [
  { clave: 'tit', nombre: 'Títulos', ejemplo: 'Mis cuentas', min: 90, max: 125 },
  { clave: 'mon', nombre: 'Montos', ejemplo: 'Bs 2.310,00', min: 90, max: 120 },
  { clave: 'txt', nombre: 'Textos y explicaciones', ejemplo: 'Pagado Bs 400 de Bs 1.000', min: 90, max: 130 },
  { clave: 'bot', nombre: 'Botones y menú', ejemplo: 'Guardar gasto', min: 90, max: 110 },
];
export const PASO = 5;

// El valor guardado de un grupo (100 = como en el diseño), siempre dentro de sus límites
export function valor(clave) {
  const g = GRUPOS.find((x) => x.clave === clave);
  const v = Number((datos.ajustes.letras || {})[clave]) || 100;
  return Math.min(g.max, Math.max(g.min, Math.round(v / PASO) * PASO));
}

export function aplicarLetras() {
  for (const g of GRUPOS) document.documentElement.style.setProperty(`--e-${g.clave}`, String(valor(g.clave) / 100));
}

// Sube o baja un grupo (o 'todas'). Devuelve true si algo cambió.
export async function cambiarLetra(clave, direccion) {
  const actual = { ...(datos.ajustes.letras || {}) };
  const claves = clave === 'todas' ? GRUPOS.map((g) => g.clave) : [clave];
  let cambio = false;
  for (const c of claves) {
    const g = GRUPOS.find((x) => x.clave === c);
    const nuevo = Math.min(g.max, Math.max(g.min, valor(c) + direccion * PASO));
    if (nuevo !== valor(c)) cambio = true;
    actual[c] = nuevo;
  }
  if (!cambio) return false;
  await guardarAjuste('letras', actual);
  aplicarLetras();
  return true;
}

export async function restablecerLetras() {
  await guardarAjuste('letras', {});
  aplicarLetras();
}

export function sonLasNormales() {
  return GRUPOS.every((g) => valor(g.clave) === 100);
}
