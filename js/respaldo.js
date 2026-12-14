// =========================================================
// respaldo.js · Exportar e importar el respaldo (archivo JSON)
//
// Como los datos viven solo en el celular, si se pierde o se
// borra el celular, se pierden. El respaldo es un archivo con
// TODOS los datos, que la persona guarda donde quiera (Drive,
// WhatsApp a sí mismo, la PC…). Con "Importar" se recupera.
// =========================================================

import { datos, guardarAjuste, reemplazarTodo } from './db.js';
import { diasDesde, fechaCorta, hoy } from './dinero.js';
import { confirmar, aviso, esc } from './ui.js';

const DIAS_ENTRE_RESPALDOS = 14;
const VERSION_RESPALDO = 2; // 2: incluye deudas y programados (la versión 1 se sigue pudiendo importar)

// Ajustes que NO van en el respaldo: el PIN se queda en cada celular.
// Así, si alguien olvida su PIN, puede borrar e importar su respaldo.
const AJUSTES_PROPIOS_DEL_CELULAR = ['pin', 'ocultarMontos', 'respaldoPospuesto'];

export function armarRespaldo() {
  const ajustes = { ...datos.ajustes };
  for (const clave of AJUSTES_PROPIOS_DEL_CELULAR) delete ajustes[clave];
  return {
    app: 'cash-buho',
    version: VERSION_RESPALDO,
    exportado: new Date().toISOString(),
    datos: {
      ajustes,
      cuentas: datos.cuentas,
      tipos: datos.tipos,
      casillas: datos.casillas,
      movimientos: datos.movimientos,
      deudas: datos.deudas,
      programados: datos.programados,
    },
  };
}

function esIPhone() {
  return /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

export async function exportarRespaldo() {
  const respaldo = armarRespaldo();
  respaldo.datos.ajustes.ultimoRespaldo = respaldo.exportado;
  const texto = JSON.stringify(respaldo, null, 2);
  const nombre = `cashbuho-respaldo-${hoy()}.json`;
  const archivo = new File([texto], nombre, { type: 'application/json' });

  // En iPhone, descargar archivos desde una app instalada es difícil:
  // usamos el menú "Compartir" para que la persona elija dónde guardarlo.
  if (esIPhone() && navigator.canShare && navigator.canShare({ files: [archivo] })) {
    try {
      await navigator.share({ files: [archivo], title: 'Respaldo de Cash-Búho' });
    } catch (e) {
      if (e.name === 'AbortError') return false; // la persona canceló
      throw e;
    }
  } else {
    const url = URL.createObjectURL(archivo);
    const a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  await guardarAjuste('ultimoRespaldo', respaldo.exportado);
  await guardarAjuste('respaldoPospuesto', null);
  aviso('Respaldo guardado ✓');
  return true;
}

// Abre el selector de archivos y restaura el respaldo elegido
export function elegirArchivoParaImportar() {
  return new Promise((resolver) => {
    const entrada = document.createElement('input');
    entrada.type = 'file';
    entrada.accept = '.json,application/json';
    entrada.onchange = async () => {
      const archivo = entrada.files && entrada.files[0];
      if (!archivo) return resolver(false);
      resolver(await importarRespaldo(archivo));
    };
    entrada.click();
  });
}

export async function importarRespaldo(archivo) {
  let respaldo;
  try {
    respaldo = JSON.parse(await archivo.text());
  } catch (e) {
    aviso('Ese archivo no es un respaldo de Cash-Búho.', { error: true, segundos: 4 });
    return false;
  }
  if (!respaldo || respaldo.app !== 'cash-buho' || !respaldo.datos) {
    aviso('Ese archivo no es un respaldo de Cash-Búho.', { error: true, segundos: 4 });
    return false;
  }
  if (respaldo.version > VERSION_RESPALDO) {
    aviso('Este respaldo es de una versión más nueva de la app. Actualiza la app primero.', { error: true, segundos: 5 });
    return false;
  }
  const d = respaldo.datos;
  const nombre = d.ajustes && d.ajustes.perfil ? d.ajustes.perfil.nombre : 'sin nombre';
  const hayDatos = datos.cuentas.length || datos.movimientos.length || datos.ajustes.perfil;
  const mensaje = `
    Respaldo de <b>${esc(nombre)}</b>, hecho el <b>${fechaCorta(respaldo.exportado)}</b>:
    ${(d.cuentas || []).length} cuentas y ${(d.movimientos || []).length} movimientos.
    ${hayDatos ? `<br><br><b>Esto reemplazará todo lo que hay ahora en este celular</b>
    (${datos.cuentas.length} cuentas y ${datos.movimientos.length} movimientos). No se puede deshacer.` : ''}`;
  const ok = await confirmar(mensaje, { titulo: 'Importar respaldo', si: 'Sí, reemplazar', peligro: !!hayDatos });
  if (!ok) return false;

  // El PIN de este celular se mantiene
  await reemplazarTodo(d, { pin: datos.ajustes.pin, ocultarMontos: datos.ajustes.ocultarMontos, letras: datos.ajustes.letras || {} });
  aviso('Respaldo importado ✓');
  return true;
}

// ¿Toca recordar el respaldo? (cada 2 semanas, si hay algo que respaldar)
export function tocaRecordarRespaldo() {
  const a = datos.ajustes;
  if (!a.perfil) return false;
  if (!datos.cuentas.length && !datos.movimientos.length) return false;
  if (a.respaldoPospuesto && diasDesde(a.respaldoPospuesto) < 1) return false;
  const desde = a.ultimoRespaldo || a.perfil.creado;
  return diasDesde(desde) >= DIAS_ENTRE_RESPALDOS;
}

export function textoUltimoRespaldo() {
  const u = datos.ajustes.ultimoRespaldo;
  if (!u) return 'Todavía no hiciste ningún respaldo.';
  const dias = diasDesde(u);
  const cuando = dias === 0 ? 'hoy' : dias === 1 ? 'ayer' : `hace ${dias} días`;
  return `Último respaldo: ${fechaCorta(u)} (${cuando}).`;
}

export async function posponerRecordatorio() {
  await guardarAjuste('respaldoPospuesto', new Date().toISOString());
}
