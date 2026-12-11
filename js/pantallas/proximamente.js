// =========================================================
// Próximamente · Agenda y Resumen llegan en la siguiente etapa
// =========================================================

import { cabecera, tituloVolver, menuInferior, icono } from '../ui.js';

const TEXTOS = {
  agenda: {
    titulo: 'Agenda',
    icono: 'agenda',
    texto: 'Aquí verás un calendario con tus ingresos y tus pagos fijos (alquiler, internet, luz…), con avisos antes de que venzan.',
  },
  resumen: {
    titulo: 'Resumen',
    icono: 'resumen',
    texto: 'Aquí verás en qué se fue tu dinero este mes, cómo vas con tu reparto 50 / 30 / 20 y tus reportes.',
  },
};

export function pintar(raiz, params, pantalla) {
  const t = TEXTOS[pantalla];
  raiz.innerHTML = `
  <div class="pantalla">
    ${cabecera()}
    ${tituloVolver(t.titulo)}
    <div class="glass tarjeta" style="align-items:center;text-align:center;gap:14px;padding:28px 18px">
      <div class="ico azul" style="width:56px;height:56px;border-radius:18px">${icono(t.icono, { color: '#fff', tam: 26 })}</div>
      <div class="h">Próximamente</div>
      <div class="texto">${t.texto}</div>
      <div class="sub">Llega en la próxima etapa de Cash-Búho.</div>
    </div>
  </div>
  ${menuInferior(pantalla)}`;
}
