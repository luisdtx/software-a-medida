# Cobros por domiciliación bancaria (Stripe)

Cómo cobra la web la puesta en marcha y la cuota mensual, y qué tienes que hacer tú para activarlo. Está pensado para hacerlo con calma, paso a paso, **primero en modo prueba (sin dinero real)** y después en real.

> **Todavía no está activado.** El código está listo y probado en local con un Stripe simulado (`npm run probar:cobros`). Para que funcione de verdad faltan la cuenta de Stripe, la web publicada en Netlify y las claves.

## Cómo funciona, en un minuto

1. El cliente entra en **/contratar/** (desde las tarjetas de precio o al final de la prueba gratis), elige su programa y pone los datos de su negocio: nombre, NIF o CIF, email, teléfono (opcional) y sector.
2. La web le lleva a **Stripe**, que le pide el IBAN y la firma de la **orden de domiciliación** (el «mandato SEPA»). La firma una sola vez. Stripe le cobra la **puesta en marcha** (121 € o 60,50 €, IVA incluido).
3. Un adeudo bancario tarda **unos días** en confirmarse. Mientras tanto, el cliente sale como «pendiente». Cuando Stripe confirma el cobro, pasa a «activo».
4. **El día 1 de cada mes, a las 9:00 (hora de Madrid),** la web cobra la **cuota** (30,25 € o 18,15 €, IVA incluido) a cada cliente activo. La primera cuota se cobra el mes siguiente al de la contratación.
5. **Si un cobro se devuelve:** os llega un email a ti y al cliente, y se vuelve a intentar **7 días después**. Si falla dos veces seguidas, el cliente queda como **«impagado»** y no se le cobran más cuotas hasta que tú lo reactives.
6. **El día 3 de cada mes** te llega un email con **los cobros para hacer las facturas** (cliente, NIF, base, IVA, total y estado). Stripe no hace facturas: las haces tú con tu programa de facturación.
7. En **/admin/cobros/** (con contraseña) ves todos los clientes, su estado y sus cobros. Desde ahí das de baja a un cliente, y deja de cobrársele desde el mes siguiente.

**Lo que cuesta:** solo se usa **Stripe Payments con adeudo SEPA**, que cobra una comisión fija por adeudo (0,35 € según tu cálculo; confírmala en la página de precios de Stripe). **No** se usan Stripe Billing (suscripciones, con un recargo de un 0,7 % sobre cada cobro) ni Stripe Invoicing (facturas). Ojo: Stripe también cobra una comisión por cada adeudo **devuelto** o reclamado; mira cuánto en su página de precios.

**Nunca se cobra dos veces lo mismo:** cada cobro tiene una clave fija por cliente y mes. La web lo apunta antes de pedírselo a Stripe y Stripe recibe esa misma clave, así que una repetición o un corte a medias no generan un segundo cargo. Está comprobado en las pruebas.

## Paso 1. Cuenta de Stripe y adeudo SEPA

1. Crea una cuenta en **stripe.com** y completa los datos de tu negocio y la cuenta bancaria donde quieres recibir el dinero. Stripe te pedirá verificar tu identidad.
2. En **Configuración → Pagos → Métodos de pago** (*Settings → Payments → Payment methods*), activa **Adeudo directo SEPA** (*SEPA Direct Debit*). Hazlo también con el **modo de prueba** activado (el interruptor *Test mode* arriba a la derecha). Puede que Stripe te pida algún dato más para activarlo.
3. En **Configuración → Datos públicos de la empresa** (*Public details*), pon como nombre **Software a Medida**. Es lo que verá el cliente en la orden de domiciliación y en el extracto de su banco.
4. En **Configuración → Imagen de marca** (*Branding*), sube el icono `[a]` (`public/marca/`) y pon el naranja `#F2540D`. Así la página de pago de Stripe parece parte de tu web.
5. En **Configuración → Emails a clientes** (*Customer emails*), deja **activados** los emails de adeudo SEPA. Stripe envía al cliente el justificante de la orden de domiciliación y el aviso de cada cargo.

## Paso 2. Las claves de prueba

1. Activa el **modo de prueba** en Stripe.
2. Ve a **Desarrolladores → Claves de API** (*Developers → API keys*).
3. Copia la **clave secreta**, la que empieza por `sk_test_`. No la pegues en ningún archivo de la web: va solo en Netlify (paso 4).

## Paso 3. El webhook (el aviso que Stripe manda a la web)

Stripe tiene que avisar a la web cuando un cliente contrata y cuando un cobro se confirma o se devuelve.

1. En Stripe, en **Desarrolladores → Webhooks** (*Developers → Webhooks*; en el panel nuevo se llama *Destinos de eventos*), pulsa **Añadir destino** o **Añadir endpoint**.
2. **URL:** `https://TU-DOMINIO/api/stripe-webhook` (con tu dominio real, por ejemplo `https://www.tudominio.es/api/stripe-webhook`).
3. **Eventos:** marca exactamente estos tres:
   - `checkout.session.completed`
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
4. Guárdalo y copia el **secreto de firma** (*Signing secret*), el que empieza por `whsec_`. Sirve para que la web compruebe que el aviso viene de verdad de Stripe.

## Paso 4. Las variables en Netlify

En Netlify: **Site configuration → Environment variables → Add a variable**. Añade cada una y marca **«Contains secret values»**.

| Variable | Qué poner | Para qué |
|---|---|---|
| `STRIPE_SECRET_KEY` | La clave `sk_test_…` (paso 2). En real, la `sk_live_…` | Cobrar |
| `STRIPE_WEBHOOK_SECRET` | El secreto `whsec_…` (paso 3) | Comprobar que los avisos vienen de Stripe |
| `ADMIN_CLAVE` | Una contraseña larga que te inventes: **16 caracteres o más** (mejor 24), con letras y números | Entrar en `/admin/cobros/` |
| `BREVO_API_KEY` | La clave de API de Brevo | Los emails de cobros (y el enlace de la prueba gratis) |
| `ANTHROPIC_API_KEY` | La clave de Anthropic | Leer las fotos de albaranes y tickets en la prueba (ver `PRUEBA.md`) |
| `ANTHROPIC_MODEL` | Opcional. Si no la pones, se usa `claude-haiku-5-5` | Modelo para leer las fotos |

Además, en `src/config/sitio.yaml`:
- `web.dominio`: tu dominio.
- `contacto.email`: es el **remitente** de los emails (tiene que estar **verificado en Brevo**) y la dirección donde **te llegan los avisos** de cobros.

Después de añadir las variables, vuelve a publicar: **Deploys → Trigger deploy → Deploy site**. Las variables solo se aplican a partir de esa publicación.

## Paso 5. Un cobro de prueba (sin dinero real)

Con las claves `sk_test_` puestas:

1. Abre `https://TU-DOMINIO/contratar/`, elige un programa y rellena los datos. Puedes usar el CIF de ejemplo `B12345674` y tu propio email.
2. En la página de Stripe, usa un **IBAN de prueba** (son de la documentación de Stripe; si alguno no funciona, búscalos allí: *SEPA Direct Debit test numbers*):
   - `AT611904300234573201` → el cobro **se confirma** al cabo de unos minutos.
   - `AT861904300235473202` → el cobro **se devuelve** (sirve para ver los avisos de fallo).
3. Comprueba que:
   - te llega el email **«Nuevo cliente»** y al cliente (tu email) el de **«Hemos recibido tu contratación»**;
   - en `/admin/cobros/` aparece el cliente como **«Pendiente»** y, en unos minutos, como **«Activo»**. Arriba pone **«Modo prueba»**.
4. **Probar la cuota:** en `/admin/cobros/` pulsa **«Probar el cobro mensual ahora»** (este botón solo aparece en modo prueba). Se lanza la cuota de este mes a los clientes activos. En unos minutos sale como «Cobrado».
5. **Probar un fallo:** contrata otra vez con el IBAN que se devuelve. Os llegará a ti y al cliente el email de **«Cobro devuelto»**.
6. Si algo no llega, en Stripe mira **Desarrolladores → Webhooks → tu endpoint**: ahí se ve cada aviso y si la web respondió bien (200) o con error. En Netlify, en **Logs → Functions**, se ve lo que ha pasado en cada función.

Los clientes de prueba se guardan **aparte** («clientes-prueba» y «cobros-prueba»), así que nunca se mezclan con los reales ni se les cobra con las claves reales.

## Paso 6. Pasar a cobros reales

1. Comprueba que Stripe tiene tu cuenta **activada** para cobros reales (te lo dice en el inicio del panel).
2. **Desactiva el modo de prueba** en Stripe y copia la clave secreta **real** (`sk_live_…`).
3. **Crea otra vez el webhook, ahora en modo real**, con la misma URL y los mismos tres eventos. Copia su nuevo secreto `whsec_…`. El de prueba no sirve en real.
4. En Netlify, cambia `STRIPE_SECRET_KEY` y `STRIPE_WEBHOOK_SECRET` por los valores reales y vuelve a publicar (**Trigger deploy**).
5. Entra en `/admin/cobros/`: arriba tiene que poner **«Modo real»** y la lista estará vacía (los de prueba se quedan aparte).
6. Recomendado: haz una contratación real tú mismo con tu cuenta. Después devuélvete el dinero desde Stripe (botón **Reembolsar** en el pago) y date de baja en el panel.

## El día a día

- **Cliente nuevo:** te llega un email con sus datos. Otro cuando se confirma el cobro de la puesta en marcha.
- **Día 3 de cada mes:** email **«Cobros para facturar»**. Haz con él las facturas en tu programa de facturación. Los cobros que salgan «en curso» todavía se pueden devolver; si alguno se devuelve, te llega un aviso.
- **Cobro devuelto:** el cliente recibe un email y se reintenta solo 7 días después. Si vuelve a fallar, queda **impagado**: habla con él. Cuando te pague por otra vía, pulsa **Reactivar** en el panel y se le vuelve a cobrar desde ese mes.
- **Baja:** cuando un cliente te pida la baja, pulsa **Dar de baja** en el panel. Le llega un email de confirmación y no se le cobran más cuotas. Lo ya cobrado no se toca.
- **Reembolsos:** se hacen desde el panel de Stripe.
- **Reclamaciones al banco:** con el adeudo SEPA, el titular puede pedir a su banco que le devuelva un cargo durante 8 semanas. Si pasa, Stripe te avisa por email.
- **Cambiar precios:** se cambian en `sitio.yaml`. Ojo: el nuevo precio se aplica **a todos los clientes desde el siguiente cobro**, también a los que ya tienes. **Avísales antes.**

## Límites que conviene saber

- La función que cobra cada día tiene 30 segundos para trabajar: da para unos **30 clientes por día**. Si no le da tiempo, lo que falta se cobra al día siguiente y queda apuntado en los registros. Cuando tengas más clientes, se cambia a una función «de fondo», que tiene más tiempo.
- La función diaria solo se ejecuta en la web publicada (producción), no en las versiones de prueba de Netlify.
- Que un impagado pase a **solo lectura** en su programa se hará más adelante, cuando los programas de los clientes estén en marcha.

## Para quien toque el código

| Pieza | Archivo |
|---|---|
| Página para contratar | `src/pages/contratar/index.astro` (y `gracias.astro`) |
| Panel privado | `src/pages/admin/cobros.astro` |
| Lógica común (Stripe, almacenes, cobros, emails) | `netlify/lib/cobros.mjs` y `netlify/lib/email.mjs` |
| `POST /api/contratar` | `netlify/functions/contratar.mjs` → sesión de Stripe Checkout en modo `payment`, solo `sepa_debit`, `customer_creation: "always"`, `payment_intent_data.setup_future_usage: "off_session"` |
| `POST /api/stripe-webhook` | `netlify/functions/stripe-webhook.mjs` → comprueba la firma y atiende los tres eventos |
| Cobro diario a las 9:00 de Madrid | `netlify/functions/cobros-diarios.mjs` (se lanza a las 7:00 y 8:00 UTC; solo trabaja la que cae a las 9:00 en Madrid) |
| `GET/POST /api/admin/cobros` | `netlify/functions/admin-cobros.mjs` (cabecera `x-admin-clave`) |
| Precios con IVA para las funciones | `scripts/config-funciones.mjs` los copia de `sitio.yaml` al publicar |
| Pruebas con Stripe simulado | `npm run probar:cobros` |

- **Almacenes (Netlify Blobs):** `clientes` (uno por cliente de Stripe), `cobros` (clave `AAAA-MM/cuota-<cliente>` o `AAAA-MM/puesta-<cliente>`, más `resumenes/AAAA-MM`) y `cobros-limites`. Con claves de prueba: `clientes-prueba` y `cobros-prueba`.
- **Versión de la API de Stripe:** la librería `stripe` 23 usa una versión de la API en la que el parámetro `payment_method_types` de Checkout y de los PaymentIntents **ya no existe**: se llama `allowed_payment_method_types`. Por eso el código usa `allowed_payment_method_types: ["sepa_debit"]`, que hace lo mismo: solo adeudo SEPA.
- **Validar las llamadas con el simulador oficial de Stripe:** arranca [stripe-mock](https://github.com/stripe/stripe-mock) y ejecuta `node scripts/probar-cobros.mjs --stripe-mock http://127.0.0.1:12111`.
- La variable `COBROS_SIMULACION_STRIPE_URL` solo la usan las pruebas, y solo funciona con claves de prueba. No la pongas en Netlify.
