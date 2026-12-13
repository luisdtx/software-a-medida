# Emails de restauración (bares, restaurantes, cafeterías, pastelerías y heladerías)

Textos listos para copiar en Brevo o MailerLite cuando elijas uno. Lo que va entre corchetes `[ASÍ]` es un dato tuyo.

**Una regla legal importante (LSSI y RGPD):**
- **Todo el que pide** las plantillas o la prueba recibe los emails 0, 1 y los avisos de la prueba, porque son lo que ha pedido. Esos emails **no llevan ofertas**.
- **La secuencia de venta (emails 2 a 6)** solo va a quien marcó la casilla de comunicaciones. En el programa de emails, filtra por `COMERCIAL = sí` (Brevo) o `comercial = si` (MailerLite).
- Todos los emails llevan el enlace para darse de baja (lo añade solo el programa de emails) y quién los envía.

Los enlaces llevan `utm_source=email` para que la analítica distinga las visitas que llegan desde estos emails.

---

## 0. Confirma tu email (doble confirmación)

Va a todos, al momento. En Brevo es la plantilla de «doble confirmación» (su número va en `sitio.yaml` → `brevo_plantilla_confirmacion`). En MailerLite es el email de confirmación de los ajustes de suscripción.

**Asunto:** Confirma tu email y te llegan tus plantillas
**Texto:**

> Hola:
>
> Has pedido las plantillas gratis de restauración de Software a Medida. Pulsa el botón para confirmar que este email es tuyo y te llevamos directamente a ellas.
>
> **[ Confirmar mi email ]**
>
> Si no lo has pedido tú, ignora este mensaje: no te escribiremos más.

---

## 1. Aquí tienes tu kit (entrega)

Va a todos, justo después de confirmar.

**Asunto:** Tus plantillas de restauración (guarda este email)
**Texto:**

> Hola:
>
> Aquí tienes tus plantillas. Se abren en el navegador, en el ordenador o en el móvil, y no hace falta instalar nada:
>
> **[ Abrir mis plantillas ]** → `[DOMINIO]/gracias/restauracion/descargas/?utm_source=email&utm_campaign=restauracion&utm_content=e1`
>
> Qué hay dentro:
> - **Escandallo de platos:** el coste y el margen real de cada plato.
> - **Punto de equilibrio:** cuánto tienes que vender al mes para cubrir gastos.
> - **Control de mermas:** cuánto dinero acaba en la basura y por qué.
> - **Coste de plantilla y cuadrante:** lo que te cuesta cada turno.
>
> Un consejo para empezar: abre el escandallo y mete tus 5 platos más vendidos. Son 15 minutos y es donde más sorpresas suele haber.
>
> [TU NOMBRE]
> Software a Medida

---

## Avisos de la prueba de [7] días (solo a quien pidió la prueba)

Filtra por `RECURSO = prueba`. Sin ofertas para quien no dio permiso comercial: el párrafo marcado ✱ solo va en la versión para `COMERCIAL = sí`.

**Día [5] · Asunto:** Te quedan 2 días de prueba
> Hola:
>
> Tu prueba del programa de restauración termina en 2 días. Si aún no has mirado la pantalla de **escandallo**, es la que más dice de tu carta. Recuerda que al terminar no se cobra nada ni se renueva sola.
>
> ✱ Si quieres seguir con un programa hecho para tu negocio, contesta a este email y lo hablamos.

**Día [7] · Asunto:** Tu prueba ha terminado
> Hola:
>
> Tu prueba ha terminado. No se te ha cobrado nada y no tienes que hacer nada más. Los datos que metiste se borran en [PLAZO] días.
>
> ✱ Si te ha convencido, te hacemos tu programa a medida: mándanos tu plantilla rellena y en pocos días lo tienes con todos tus datos. [100 € de puesta en marcha + 25 €/mes, más IVA, sin permanencia.] **[ Cuéntame tu idea ]** → `[DOMINIO]/contacto/?tipo=empresa&sector=restauracion&utm_source=email&utm_campaign=restauracion&utm_content=prueba7`

---

## Secuencia de venta (solo `COMERCIAL = sí`, unas 2 semanas)

Empieza al día siguiente de la entrega. Si la persona contrata o te escribe, sácala de la secuencia.

### 2. Día 1 · El plato que más vendes

**Asunto:** El plato que más vendes puede ser el que menos te deja
> Hola:
>
> Pasa mucho: el plato estrella de la carta se vende solo, pero entre el producto, las raciones generosas y la subida de precios, el margen se ha ido quedando corto sin que nadie lo note.
>
> La forma de verlo es el escandallo: sumar lo que cuesta cada ingrediente de verdad (con la merma de limpieza) y compararlo con el precio de venta sin IVA.
>
> Haz la prueba con tus 3 platos más vendidos en la plantilla de escandallo: **[ Abrir el escandallo ]** → `[DOMINIO]/gracias/restauracion/descargas/?utm_source=email&utm_campaign=restauracion&utm_content=e2`
>
> Si alguno te da un margen más bajo de lo que pensabas, ya tienes por dónde empezar: subir un poco el precio, ajustar la ración o cambiar un proveedor.
>
> [TU NOMBRE]

### 3. Día 3 · El día del mes en que empiezas a ganar

**Asunto:** ¿Qué día del mes empiezas a ganar dinero?
> Hola:
>
> Todo lo que vendes al principio de mes va a pagar el alquiler, los sueldos, la luz y el resto de gastos fijos. Solo a partir de cierto día lo que entra es beneficio. Ese día es tu **punto de equilibrio**.
>
> Saberlo cambia decisiones: si te compensa abrir los lunes, si puedes contratar a alguien más o cuánto tienes que vender en temporada baja.
>
> La plantilla de punto de equilibrio te lo calcula con tus gastos fijos y tu margen medio: **[ Calcular mi punto de equilibrio ]** → `[DOMINIO]/gracias/restauracion/descargas/?utm_source=email&utm_campaign=restauracion&utm_content=e3`
>
> [TU NOMBRE]

### 4. Día 6 · El dinero que acaba en la basura

**Asunto:** Lo que tiras también es dinero
> Hola:
>
> Producto caducado, elaboraciones que sobran, errores en cocina, invitaciones… Cada cosa parece poca, pero sumada a final de mes suele sorprender.
>
> El truco es apuntarlo una o dos semanas sin juzgar, con el motivo. Enseguida se ve si el problema es de compras, de producción o de carta.
>
> Para eso está la plantilla de mermas: **[ Abrir control de mermas ]** → `[DOMINIO]/gracias/restauracion/descargas/?utm_source=email&utm_campaign=restauracion&utm_content=e4`
>
> [TU NOMBRE]

### 5. Día 9 · Lo que la plantilla no hace sola

**Asunto:** Lo que haces a mano en la plantilla, hecho solo
> Hola:
>
> Las plantillas funcionan, pero tienen un límite: alguien tiene que meter los datos a mano, cada semana, y acordarse de mirarlas.
>
> Un programa a medida hace lo mismo, solo: junta ventas, compras, mermas y turnos, te enseña cada mes qué platos y qué turnos te dejan dinero, y te avisa cuando algo se tuerce. Se abre en el ordenador o en el móvil, y está hecho con tus platos y tu forma de trabajar.
>
> Puedes verlo funcionando con datos de ejemplo aquí: **[ Ver la demo ]** → `[DOMINIO]/restauracion/?utm_source=email&utm_campaign=restauracion&utm_content=e5#programa`
>
> Y si quieres tocarlo, pide la prueba gratis de [7] días: sin tarjeta y sin cobro automático.
>
> [TU NOMBRE]

### 6. Día 13 · Mándanos tu plantilla

**Asunto:** Mándanos tu plantilla y lo tienes en pocos días
> Hola:
>
> Si has rellenado alguna plantilla, ya tienes hecha la mitad del trabajo. Mándanosla y te preparamos tu programa a medida con todos tus datos cargados.
>
> Cómo funciona:
> 1. Nos cuentas qué quieres controlar (contestando a este email o en la web).
> 2. Te enseñamos un boceto gratis, antes de pagar nada.
> 3. Si te convence, lo ponemos en marcha: [100 € + IVA] una vez y [25 €/mes + IVA], sin permanencia. La cuota incluye la nube, las copias de seguridad y los ajustes del día a día.
>
> **[ Cuéntame tu idea ]** → `[DOMINIO]/contacto/?tipo=empresa&sector=restauracion&utm_source=email&utm_campaign=restauracion&utm_content=e6`
>
> Un recordatorio: es una herramienta interna para decidir mejor. No presenta impuestos ni sustituye a tu gestoría ni a tu programa de caja.
>
> [TU NOMBRE]
