# Cash-Búho · Reglas y decisiones del proyecto

App de finanzas personales para un grupo de jóvenes. Este archivo guarda las reglas
de trabajo y las decisiones ya tomadas. Léelo al empezar cada sesión.

## Cómo trabajar con el usuario
- Hablar SIEMPRE en español, con palabras simples. El usuario es principiante.
- Explicar cada paso ANTES de hacerlo.
- No cambiar nada hasta que el usuario diga que sí.
- Trabajar una parte a la vez. Al terminar cada parte: explicar cómo probarla en
  Chrome en su PC y esperar su confirmación antes de seguir.
- Si algo no está claro en el diseño, preguntar en vez de inventar. Las preguntas van en **negrita**.
- Guardar versiones con Git y explicar qué hace cada comando antes de usarlo.
- Pedir permiso antes de instalar cualquier programa o paquete, diciendo para qué sirve.
- Las preguntas sin resolver (ver abajo) NO se deciden por cuenta propia.

## Decisiones técnicas
- PWA: app web instalable desde un enlace, funciona sin internet, se actualiza sola.
  No se publica en Play Store ni App Store. Debe funcionar en Android y iPhone.
- HTML, CSS y JavaScript simples. Sin frameworks complicados.
- Datos SOLO en el celular de cada persona, en IndexedDB. Sin servidor, sin login
  con correo, nadie más ve los datos.
- Respaldo manual: "Exportar respaldo" descarga un JSON con todos los datos;
  "Importar respaldo" lo restaura avisando antes de reemplazar. La app recuerda
  hacer respaldo cada 2 semanas.
- Hosting gratis (GitHub Pages o Cloudflare Pages). Se decide al final.
- Base_de_datos/01_usuario_unico.sql (Supabase) NO se usa en esta etapa.
- Los montos se guardan en centavos (números enteros) para evitar errores de redondeo.

## Diseño (de Delfín)
- Respetar colores, logo, íconos y la fuente Inter. Inter va incluida dentro de la
  app (archivos de fuente locales), no cargada de internet.
- Colores principales del diseño: verde #0F7B5F / #0F6B53, texto #14211B / #33413A,
  azul #1F4E8C, naranja #D9822B, rojo #A3342A, marrón ahorro #8A4B0F, morado #5B3FA6.
- Estilo "vidrio" (tarjetas translúcidas con desenfoque) y botones 3D, fondo ilustrado.
- Íconos: SVG de línea dentro del diseño (reutilizarlos).
- Los montos que aparecen en el diseño son de ejemplo.

## Sistema financiero
1. Enfoque de autosuficiencia: recibir ingresos → pagar diezmos y ofrendas →
   pagarse a uno mismo (ahorro) → pagar necesidades y deseos.
2. Regla 50/30/20: 50% necesidades, 30% gustos, 20% ahorro.
3. El hombre más rico de Babilonia: guardar al menos una parte de todo lo que se gana.

Cómo se aplica:
- Al guardar un ingreso ordinario se reparte: primero 20% ahorro, luego 50%
  necesidades y 30% gustos. Se elige a qué cuenta va cada parte. Los porcentajes se
  cambian en Ajustes.
- Cada gasto se marca como Necesidad, Gusto o Ahorro.
- El diezmo es un GASTO. El tipo "Diezmo y ofrendas" viene creado, primero en la
  lista, en el grupo Necesidades, y se muestra en su propia línea en Resumen y
  Reportes. Es un tema religioso e importante: tratarlo con respeto.
- Al guardar un ingreso, la app puede ofrecer el acceso rápido "Registrar diezmo y
  ofrendas". Se puede apagar en Ajustes.
- El ahorro acumulado es un monto apartado, NO una cuenta.
  Disponible para gastar = total en cuentas − ahorro apartado.
- Pasar dinero entre cuentas NO cuenta como gasto.

## Cambios al diseño porque no hay cuenta en la nube
- "Crea tu cuenta" → "Configura tu app" (primera vez): nombre, día de cobro, ciudad,
  moneda (Bolivianos) y PIN opcional. Sin correo ni contraseña.
- Mi perfil: "Cambiar contraseña" → "Cambiar PIN"; "Cerrar sesión" → "Bloquear app";
  "Borrar cuenta" → "Borrar todos mis datos de este celular".
- Ajustes: tarjeta "Respaldo" con Exportar, Importar y fecha del último respaldo.

## Etapas
Etapa 1 (actual):
1. Configura tu app.
2. Mis cuentas: crear efectivo, bancos y QR; pasar dinero entre cuentas.
3. Nuevo ingreso con reparto 20/50/30.
4. Nuevo gasto con tipo, grupo y cuenta (sin "Leer recibo con foto").
5. Inicio: disponible para gastar, ahorro apartado, saldos y últimos movimientos.
6. Exportar e importar respaldo, con recordatorio.
7. Instalable (manifiesto e íconos) y sin internet (service worker).

Para después: Resumen, Agenda, Reportes, Manuales, estilos de Ajustes, leer recibo
con foto, Supabase.

## Preguntas sin resolver (no decidir sin el usuario)
- Deudas: el diseño no tiene dónde registrarlas.
- Ingresos extraordinarios: ¿se reparten o van completos al ahorro?
- Agenda muestra gastos Bs 3.190 y Resumen Bs 2.490 en el mismo mes: aclarar qué suma cada una.
- "Tasa de ahorro" en Reportes: qué número debe mostrar.
- Moneda: ¿solo bolivianos o también dólares?

## Cómo está organizado el código
- index.html: la única página. Las pantallas se cambian por la dirección (#/inicio, #/cuentas, #/ingreso, #/gasto, #/ajustes, #/perfil).
- css/estilos.css: colores y formas del diseño (variables arriba).
- js/db.js (IndexedDB y datos en memoria), js/dinero.js (cálculos, formato "Bs 2.310,00"),
  js/respaldo.js, js/seguridad.js (PIN), js/ui.js (íconos, ventanas, avisos), js/nav.js, js/instalar.js, js/app.js (arranque y rutas).
- js/pantallas/: un archivo por pantalla.
- sw.js: modo sin internet. AL PUBLICAR CAMBIOS: subir VERSION en sw.js y en js/version.js (iguales),
  y si se agrega un archivo nuevo, sumarlo a la lista ARCHIVOS de sw.js.
- diseno/: el diseño original de Delfín, solo como referencia (no lo usa la app).
- Los montos se guardan en centavos. Movimientos: clase 'ingreso' (con partes: grupo, monto, cuentaId),
  'gasto' (tipoId, grupo, cuentaId) o 'transferencia' (desdeId, haciaId).

## Decisiones provisionales de la Etapa 1 (el usuario pidió avanzar; se pueden cambiar)
- Sin datos de ejemplo: solo viene creado "Diezmo y ofrendas". Hay textos guía en cada lugar.
- Ingresos extraordinarios: como la regla no está decidida, la persona elige en cada uno
  "Repartirlo 20/50/30" o "Todo al ahorro".
- Moneda: solo Bolivianos (campo visible pero fijo).
- Gasto del grupo Ahorro: baja el ahorro apartado. Si supera el 20% de lo ahorrado, solo AVISA (no bloquea).
- "Ahorro que ya tenías": campo opcional en Configura y en Ajustes (se suma al ahorro apartado).
- Diezmo rápido: el monto queda vacío; se muestra "el 10% es Bs X" con un botón "Usar" opcional.
- PIN de 4 números. Se pide al abrir y al volver después de 5 minutos. El respaldo NO incluye el PIN.
- Aviso "Gustos al X%" en Inicio cuando se gastó 80% o más de la parte de gustos de los ingresos del mes.
- Un gasto puede cambiar de grupo solo para ese gasto (el diezmo siempre es Necesidad).
- Sin botón "Foto" ni campana en Inicio; Agenda y Resumen muestran "Próximamente".
- Para borrar una cuenta, primero hay que borrar sus movimientos.

## Estado del trabajo
- Repositorio en GitHub: nicolasoliversullca-alt/cash-buho (público). Claude trabaja en
  una computadora en la nube, no en la PC del usuario: todo se sube a GitHub.
- Etapa 1 construida completa (v1.0.0) y probada en navegador automático. Falta que el usuario la
  pruebe con GitHub Pages y confirme.
