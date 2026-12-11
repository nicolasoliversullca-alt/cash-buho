// =========================================================
// nav.js · Pasar de una pantalla a otra
//
// La app tiene una sola página. La parte después del "#" en la
// dirección (por ejemplo  ...index.html#/cuentas) dice qué
// pantalla mostrar. app.js escucha esos cambios y dibuja.
// =========================================================

export const nav = {
  // app.js reemplaza esta función por la que dibuja de verdad
  refrescar() {},
};

// Ir a una pantalla. Ej.: ir('#/gasto?diezmo=1')
export function ir(ruta) {
  if (location.hash === ruta) nav.refrescar();
  else location.hash = ruta;
}

// Lee la ruta actual: "#/gasto?id=abc" → { pantalla: 'gasto', params: { id: 'abc' } }
export function rutaActual() {
  const h = location.hash.replace(/^#\/?/, '');
  const [pantalla, consulta = ''] = h.split('?');
  return { pantalla: pantalla || 'inicio', params: Object.fromEntries(new URLSearchParams(consulta)) };
}
