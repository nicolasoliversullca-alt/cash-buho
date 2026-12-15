# Cash-Búho · Lista de pendientes

Actualizada: 15 de diciembre de 2026 (versión de la app: 1.3.0).

Quién lo dijo:
- **[Tú]**: notas tuyas o de la reunión con Delfín.
- **[Claude]**: consejos y recordatorios míos.

Nada de esta lista está hecho todavía. Lo marcado con ❓ necesita una respuesta antes de empezar.

---

## 1. Cambios pedidos en la reunión con Delfín

### 1.1 Disponible para gastar separado en Necesidades y Gustos · [Tú]
> Nota: "Disponible para gastar Necesidades/gustos"

- [Claude] Entiendo que, en vez de un solo número, Inicio mostraría cuánto queda para **Necesidades** y cuánto para **Gustos**.
- ❓ ¿Se reemplaza el número "Disponible para gastar" o se agregan dos números debajo de él?
- ❓ ¿Lo que queda se cuenta por mes (lo asignado este mes menos lo gastado) o en total desde el inicio?

### 1.2 Con diezmo, el ahorro baja de 20% a 10% · [Tú]
> Nota: "Una vez que selecciones la opción de diezmos y ofrendas, el porcentaje de 20% baje a 10%, ya que un diezmo es el 10% de las ganancias."

- [Claude] Entiendo que, con el diezmo encendido, cada ingreso se reparte así: **10% diezmo y ofrendas, 10% ahorro, 50% necesidades y 30% gustos**. Hoy el diezmo es un gasto aparte que la persona registra si quiere.
- ❓ ¿El diezmo pasa a ser una parte fija del reparto, que se separa sola como el ahorro? ¿O solo baja el ahorro a 10% y el diezmo se sigue registrando a mano?
- ❓ ¿Dónde se elige? Propuesta: en Configura (la primera vez) y en Ajustes, con un interruptor "Pago diezmo y ofrendas".
- ❓ ¿Las ofrendas van dentro de ese 10% o se suman aparte?

### 1.3 Opción de borrar todos mis datos para empezar de nuevo · [Tú]
> Nota: "Opción de restaurar todos mis datos para empezar de nuevo"

- [Claude] Ya existe en **Mi perfil → "Borrar todos mis datos de este celular"**. Pide escribir BORRAR y ofrece hacer un respaldo antes. Quizás Delfín no la encontró.
- Propuesta [Claude]: poner también un botón **"Empezar de nuevo"** en Ajustes, que sea fácil de ver.
- ❓ Al empezar de nuevo, ¿se borra todo o se guardan el nombre, el PIN y los tipos de gasto?

### 1.4 Versión Premium · [Tú]
> Notas: "Dólar es premium, más de 3 cuentas es premium", "Premium: notificaciones de lo que viene, calendario", "Reportes para premium".

Lo que sería Premium:
- Usar **dólares** (hoy la app es solo en bolivianos).
- Tener **más de 3 cuentas**.
- **Avisos de lo que viene** y la **Agenda (calendario)**.
- **Reportes** (estado de resultados, flujo de efectivo, PDF y Excel).

Lo que tienes que saber [Claude] antes de empezar:
- **Cómo se paga y cómo se activa.** La app no tiene servidor ni cuentas. Sin servidor, la forma más simple es un **código de activación**: la persona paga (por ejemplo con QR) y Delfín le manda un código. Ese código se puede compartir o copiar. Para que sea seguro de verdad hace falta un servidor y llevar un registro de quién pagó. Eso cambia una decisión de Delfín ("sin servidor").
- **El código es público.** El repositorio es público, así que cualquiera que sepa programar puede ver cómo se activa el Premium. Para un Premium serio, el repositorio debería ser privado. Con un repositorio privado, GitHub Pages es de pago, así que habría que publicar la app en otro lugar, por ejemplo Cloudflare Pages, que es gratis.
- **Qué pasa con lo que ya existe.** Hoy cualquiera puede usar la Agenda, los Reportes y crear más de 3 cuentas. Hay que decidir qué ve alguien que no es Premium: un candado con "Hazte Premium", o que esas partes no aparezcan.
- **Avisos.** Hoy los avisos solo aparecen al abrir la app. Avisar con la app cerrada (notificaciones en el celular) necesita un servidor. En iPhone, además, solo funciona si la app está instalada.

❓ Preguntas para Delfín:
- ¿Cuánto cuesta el Premium? ¿Es un pago único, mensual o anual?
- ¿Cómo se paga: QR, transferencia, efectivo?
- ¿Basta con un código de activación (simple, pero se puede compartir) o quiere algo más seguro, con servidor?
- Si alguien tenía más de 3 cuentas y no es Premium, ¿qué pasa con esas cuentas? Propuesta: las ve, pero no puede crear nuevas.
- ¿La campanita (pendientes de hoy) sigue gratis y solo "lo que viene" es Premium?
- ¿El Resumen del mes sigue gratis y solo los Reportes son Premium?
- En dólares: ¿cada cuenta tiene su moneda? ¿Se usa un tipo de cambio para los totales? ¿Quién lo pone?

---

## 2. Decisiones que tomé yo y Delfín todavía no confirmó · [Claude]
1. La Agenda suma lo registrado más lo programado que falta del mes. El Resumen suma solo lo registrado.
2. Un pago fijo se registra como gasto cuando se toca "Pagar", no solo.
3. Pagar una deuda cuenta como gasto de Necesidad ("Pago de deudas").
4. Recibir un préstamo, prestar o cobrar mueve las cuentas, pero no es ingreso ni gasto. Sale en Flujo de efectivo.

---

## 3. Lo que hay que probar en los celulares · [Claude]
Hasta ahora todo se probó en un navegador automático. Falta probarlo en celulares de verdad:

- [ ] Instalar la app en **Android** (Chrome → "Instalar app").
- [ ] Instalar la app en **iPhone** (Safari → Compartir → "Agregar a inicio").
- [ ] Que abra **sin internet** (modo avión).
- [ ] Que se **actualice sola** al subir una versión nueva y muestre "Cash-Búho se actualizó ✓".
- [ ] La **guía de bienvenida** la primera vez, "Saltar guía" y "Ver la guía otra vez".
- [ ] **Ingreso** con reparto y "Sumarlo solo cada mes": que al mes siguiente se sume solo y la campanita pregunte si llegó.
- [ ] **Diezmo** después de un ingreso.
- [ ] **Deudas en cuotas** con "descontar automáticamente": la pregunta "¿Se pagó?" el día de la cuota.
- [ ] **Campanita**: que cada pendiente desaparezca al resolverlo.
- [ ] **Reportes**: el PDF y el Excel se descargan y se abren en el celular (en iPhone se comparten).
- [ ] **Respaldo**: exportar, borrar todo e importar. Que vuelva todo.
- [ ] **PIN**: bloqueo al abrir y después de 5 minutos.
- [ ] **Tamaño de letra** al máximo en un celular chico.

---

## 4. Mis sugerencias · [Claude]
Ninguna está hecha. Son ideas que no cambian la esencia de la app:

1. **Metas de ahorro**: ponerle nombre al ahorro (fondo de emergencia, estudios, misión) y ver una barra de avance.
2. **Fondo de emergencia**: sugerir juntar unos 3 meses de necesidades, como enseña el enfoque de autosuficiencia.
3. **Límite por tipo de gasto**: por ejemplo, "Comida: máximo Bs 800" y un aviso al llegar al 80%.
4. **Buscar y filtrar movimientos** por mes, cuenta o tipo.
5. **Repetir un gasto frecuente** con un toque (pasaje, almuerzo).
6. **Resumen anual de diezmos y ofrendas** en Reportes.
7. **Un consejo corto** de El hombre más rico de Babilonia o de autosuficiencia en Inicio, que cambie cada semana.
8. **Código QR y página "Cómo instalar"**, para que sea más fácil que la gente instale la app.
9. **Un nombre propio para el enlace** (por ejemplo `cashbuho.com`, unos 10 a 15 dólares al año).

Si se hace el Premium, algunas de estas ideas podrían ser parte de él (metas, límites, resumen anual).

---

## 5. Orden de trabajo que recomiendo · [Claude]
1. Resolver con Delfín las preguntas ❓ de 1.1, 1.2 y 1.3. Son cambios pequeños y los puedo hacer en seguida.
2. Probar en los celulares (sección 3).
3. Decidir cómo funcionará el Premium (1.4). Es el cambio más grande y define si hace falta servidor.
4. Después, las sugerencias que elijan.
