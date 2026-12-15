# Cash-Búho · Reglas y decisiones del proyecto

App de finanzas personales para un grupo de jóvenes. El cliente es **Delfín**: todo lo del
diseño y las instrucciones vienen de él y se hace "tal cual él pidió". Lo que Claude agregó
de más (avisos, ahorro inicial, etc.) se mantiene, acomodado a lo que él pidió. Este archivo guarda las reglas
de trabajo y las decisiones ya tomadas. Léelo al empezar cada sesión.

Lista de pendientes, notas de reuniones con Delfín y sugerencias: ver **PENDIENTES.md**.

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
- Hosting: GitHub Pages → https://nicolasoliversullca-alt.github.io/cash-buho/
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
- Al guardar un ingreso (ordinario O extraordinario) se reparte: primero 20% ahorro, luego 50%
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

## Decisiones de Delfín sobre las preguntas (ya resueltas)
- Deudas: cuadrito "Deudas" en Inicio (junto a Ingreso y Gasto) que abre la pantalla #/deudas con
  dos secciones: "Mis deudas" y "Mis deudores" (así se llaman, pedido del usuario).
  Se elige en cuántos pagos se devuelve: un solo pago, semanal, mensual o personalizado
  (número de pagos, fecha del primero y monto de cada cuota; la última cuota se ajusta).
  Opción "descontar automáticamente": al abrir la app en la fecha de una cuota (o después),
  la app PREGUNTA si se pagó. Sí → se registra el pago/cobro de esa cuota en la cuenta elegida.
  No → queda "atrasada". Si no responde → queda en la campanita como tarea pendiente.
  Las fechas de las cuotas salen en el calendario de la Agenda y en la campanita.
- Al crear una deuda o deudor se puede indicar de/a qué cuenta salió/entró el dinero (botones de
  cuentas con "+ Agregar cuenta"). El interruptor se activa tocando toda la fila.
- Ingresos extraordinarios: también se reparten 20/50/30.
- Tasa de ahorro (Reportes) = resultado ÷ ingresos (lo que te quedó de lo que ganaste).
- Moneda: solo bolivianos por ahora.
- Agenda: se puede programar un ingreso fijo que se SUMA SOLO cada mes al llegar su fecha, y se
  puede editar o quitar ("No llegó") si el pago no llegó como se esperaba.
- Nuevo ingreso ordinario: opción "Sumarlo solo cada mes" (encendida si esa casilla todavía no se
  suma sola). Crea el ingreso fijo en la Agenda con el mismo monto, día y cuentas.
- Guía de bienvenida la primera vez (ventanitas que iluminan cada parte de Inicio), con
  "Saltar guía". Se vuelve a ver en Ajustes → "Ver la guía otra vez".
- Las notificaciones solo aparecen al abrir la app (no hay avisos con la app cerrada).
- Campanita: botón desplegable con todo lo pendiente (ingresos automáticos por confirmar,
  diezmo, pagos fijos cercanos, deudas por vencer, respaldo, gustos).
- Sin "Leer recibo con foto" y sin Manuales por ahora.
- No cambiar el estilo de la app (no se hace la personalización de estilos de Ajustes).
- Tamaño de letra (pedido del usuario): en Ajustes → "Tamaño de letra" se cambia por grupos
  (Títulos 90–125%, Montos 90–120%, Textos 90–130%, Botones y menú 90–110%, de 5 en 5) o todas a
  la vez. Los límites se probaron en un celular de 360 px para que nada se salga del diseño.
  Cada font-size del CSS usa calc(Npx * var(--e-tit|mon|txt|bot)); al agregar texto nuevo, usar
  una de esas variables. Las casillas de escribir quedan entre 16 y 18 px (las fechas en 16 px).
  Los montos grandes van en una línea y se achican solos si no caben (encogerMontos en ui.js).
  El tamaño es de cada celular: importar un respaldo no lo cambia.

## Decisiones provisionales (Delfín no las respondió; se pueden cambiar)
- Agenda suma lo registrado + lo programado que falta del mes; Resumen suma SOLO lo registrado.
  (Por eso en el diseño los números eran distintos.)
- Un pago fijo se registra como gasto cuando la persona toca "Pagar" (no se resta solo).
- Pagar una deuda es un gasto de Necesidad con el tipo "Pago de deudas" (tipo fijo y oculto en las listas).
- Recibir un préstamo, prestar dinero y cobrar a un deudor mueven las cuentas, pero NO son
  ingreso ni gasto (salen en Reportes → Flujo de efectivo).
- Sin datos de ejemplo: solo viene creado "Diezmo y ofrendas". Hay textos guía en cada lugar.
- Gasto del grupo Ahorro: baja el ahorro apartado. Si supera el 20% de lo ahorrado, solo AVISA (no bloquea).
- "Ahorro que ya tenías": campo opcional en Configura y en Ajustes (se suma al ahorro apartado).
- Diezmo rápido: el monto queda vacío; se muestra "el 10% es Bs X" con un botón "Usar" opcional.
- PIN de 4 números. Se pide al abrir y al volver después de 5 minutos. El respaldo NO incluye el PIN.
- Un gasto puede cambiar de grupo solo para ese gasto (el diezmo y el pago de deudas siempre son Necesidad).
- Para borrar una cuenta, primero hay que borrar sus movimientos.

## Cómo está organizado el código
- index.html: la única página. Pantallas por dirección: #/inicio, #/cuentas, #/ingreso, #/gasto,
  #/deudas, #/agenda, #/resumen, #/reportes, #/ajustes, #/perfil.
- css/estilos.css: colores y formas del diseño (variables arriba).
- js/db.js (IndexedDB y datos en memoria; almacenes: ajustes, cuentas, tipos, casillas, movimientos,
  deudas, programados), js/dinero.js (cálculos, formato "Bs 2.310,00", resumenPeriodo para Resumen y
  Reportes), js/programados.js (ingresos que se suman solos), js/avisos.js (lista de la campanita),
  js/excel.js (arma el .xlsx sin librerías), js/cuotas.js (plan de pagos de deudas y la pregunta
  "¿se pagó?"), js/guia.js (guía de bienvenida), js/letras.js (tamaño de letra y sus límites), js/respaldo.js (versión 2: incluye deudas y programados;
  acepta respaldos versión 1), js/seguridad.js (PIN), js/ui.js (íconos, ventanas, avisos), js/nav.js,
  js/instalar.js, js/app.js (arranque y rutas).
- js/pantallas/: un archivo por pantalla.
- sw.js: modo sin internet. AL PUBLICAR CAMBIOS: subir VERSION en sw.js y en js/version.js (iguales),
  y si se agrega un archivo nuevo, sumarlo a la lista ARCHIVOS de sw.js.
- diseno/: el diseño original de Delfín, solo como referencia (no lo usa la app).
- Los montos se guardan en centavos. Movimientos: clase 'ingreso' (con partes: grupo, monto, cuentaId),
  'gasto' (tipoId, grupo, cuentaId; deudaId si paga una deuda; programadoId+mesProgramado si es pago fijo),
  'transferencia' (desdeId, haciaId) o 'deudaMov' (sub: recibido, prestado o cobro; deudaId, cuentaId).
- Deuda: { lado 'debo'|'meDeben', persona, concepto, monto, fecha, plan, cuotas [{fecha, monto}],
  fechaLimite (= última cuota), auto, cuentaAuto, noPagadas {fecha: true}, movInicialId }.
  Qué cuota está pagada se calcula sumando lo pagado de la cuota más antigua a la más nueva.
- Ingreso automático: clase 'ingreso' con automatico:true, confirmado, programadoId y mesProgramado.
  "No llegó" lo borra y marca el mes en programado.omitidos para que no se vuelva a sumar.

## Estado del trabajo
- Repositorio en GitHub: nicolasoliversullca-alt/cash-buho (público). Claude trabaja en
  una computadora en la nube, no en la PC del usuario: todo se sube a GitHub.
- v1.0.0: Etapa 1 (configura, cuentas, ingreso, gasto, inicio, respaldo, PWA).
- v1.1.0: Deudas, Agenda (calendario y programados), campanita, Resumen y Reportes (PDF y Excel).
- v1.2.0: "Mis deudas"/"Mis deudores", cuotas con pago automático (con pregunta), arreglo del
  interruptor y elección de cuenta en deudas, "Sumarlo solo cada mes" en ingresos, guía de bienvenida.
- v1.3.0: Tamaño de letra en Ajustes (por grupos, con límites) y montos largos en una sola línea.
  Probado en navegador automático (incluye actualizar desde datos de la v1.0.0). Falta que el
  usuario y Delfín lo prueben en sus celulares.
- Más adelante (solo si lo piden): sugerencias propias del usuario para Delfín, foto de recibo,
  manuales, estilos, Supabase.
