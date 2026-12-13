# Datos pendientes

Todo lo que falta para publicar la web. Casi todo se rellena en **un solo archivo**:
`src/config/sitio.yaml`. Sustituye cada marcador `[ASÍ]` por el dato real.

> Truco: con `npm run pendientes` la web te lista los marcadores que quedan y dónde están.

## 1. Imprescindible para publicar

| Marcador | Qué poner | Dónde |
|---|---|---|
| `[DOMINIO]` | Tu dominio con `https://`, por ejemplo `https://www.tudominio.es` | `sitio.yaml` → `web.dominio` |
| `[EMAIL]` | Email de contacto (aparece en la web y en los textos legales) | `sitio.yaml` → `contacto.email` y `titular.email_legal` |
| `[WHATSAPP]` | Número con prefijo, solo cifras: `34600123456` | `sitio.yaml` → `contacto.whatsapp` |
| `[PLAZO DE RESPUESTA]` | Cuánto tardas en contestar, por ejemplo «en menos de 24 horas laborables» | `sitio.yaml` → `contacto.plazo_respuesta` |

## 2. Datos legales (los revisará tu gestoría)

| Marcador | Qué poner |
|---|---|
| `[NOMBRE Y APELLIDOS O RAZÓN SOCIAL]` | Tu nombre completo si eres autónomo, o el nombre de la sociedad |
| `[NIF O CIF]` | NIF (autónomo) o CIF (sociedad) |
| `[DOMICILIO FISCAL COMPLETO]` | Calle, número, código postal, ciudad y provincia |
| `[DATOS DEL REGISTRO MERCANTIL O DEJAR EN BLANCO]` | Solo si es una sociedad. Si eres autónomo, deja `""` |
| `[FECHA DE REVISIÓN]` | Fecha en la que tu gestoría revise los textos legales |
| `[30]` (días de borrado tras la baja) | Confirma cuántos días guardas los datos tras una baja antes de borrarlos | 

## 3. Redes y contenido

| Marcador | Qué poner |
|---|---|
| `[INSTAGRAM]` | Enlace a tu perfil: `https://www.instagram.com/tuusuario` |
| `[@USUARIO_INSTAGRAM]` | Tu usuario, con la arroba |
| Vídeos de demo | Se añadirán en la fase de «Ejemplos»: enlaces de YouTube o Instagram |
| `[TESTIMONIO CLIENTE 1-3]` | Opiniones reales de clientes, con su permiso. Mientras no las tengas, la sección está oculta (`testimonios.mostrar: false`). **Nunca inventes opiniones.** |

## 4. Decisiones que conviene confirmar

- **Promesas de la cuota.** La web dice que los datos se guardan «en servidores de la Unión Europea» y con «copias de seguridad automáticas». Cuando elijas dónde alojar los programas de tus clientes, asegúrate de que cumple las dos cosas (o cambia el texto en `precios.cuota_incluye`).
- **Contrato de encargo del tratamiento.** Como los datos de tus clientes estarán en la nube que tú gestionas, la ley te considera «encargado del tratamiento». Va incluido como anexo en las condiciones de contratación (fase de páginas legales). Tu gestoría debe revisarlo.
- **Forma de pago de la cuota** (domiciliación, tarjeta, transferencia…): se añadirá a las condiciones de contratación.

## 5. Ya decidido (para que conste)

- Logo: variante A (tipográfica), versión clara como principal; icono `[a]` sobre fondo oscuro.
- Lema corto: «Tu negocio pregunta. Tu programa responde.»
- Precios sin IVA: empresas 100 € + 25 €/mes; trabajadores 50 € + 15 €/mes. A los trabajadores se les muestra el precio con IVA incluido (60,50 € y 18,15 €/mes), como exige la ley para particulares.
- Cuota: incluye acceso, nube, copias, mejoras y ajustes del día a día. Lo grande (un módulo o un programa nuevo) se presupuesta antes.
- Sin permanencia. Boceto gratis antes de pagar.
- Demo del programa real a cambio del email (en vez de un Excel descargable).
